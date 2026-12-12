<?php

namespace App\Services\Events;

use Illuminate\Support\Facades\DB;
use App\Models\User;
use App\Models\Event;
use App\Models\EventInvitation;
use Illuminate\Auth\Access\AuthorizationException;
use App\Services\DatabaseActorContext;

class EventService
{   
    public function __construct(
        protected DatabaseActorContext $actorContext
    )
    {}

    public function createEvent(User $user, array $data): Event
    {
        return DB::transaction(function () use ($user, $data) {

            //Set the actor ID so the trigger knows who created the event
            $this->actorContext->set($user);

            try {
                $event = Event::create([
                    ...$data,
                    'created_by' => $user->user_id,
                    'status' => 'draft',
                ]);

                return $event->refresh();

            } finally {
                $this->actorContext->set($user);
            }
        });
    }

    public function registerForEvent(User $user, int $eventId): array
    {
        $result = DB::select(
            'CALL sp_register_for_event(?, ?)',
            [
                $eventId,
                $user->user_id,
            ]
        );

        return [
            'event_registration_id' => $result[0]->event_registration_id,
            'registration_status' => $result[0]->registration_status,
        ];
    }

    public function publishEvent(User $user, int $eventId): array
    {
        $result = DB::select('CALL sp_publish_event(?, ?)', [
            $eventId,
            $user->user_id,
        ]);

        return [
            'event_id' => $result[0]->event_id,
            'event_status' => $result[0]->event_status,
        ];
    }

    public function cancelEvent(
        User $user,
        int $eventId,
        string $reason
    ): array {
        $result = DB::select('CALL sp_cancel_event(?, ?, ?)', [
            $eventId,
            $user->user_id,
            $reason,
        ]);

        return [
            'event_id' => $result[0]->event_id,
            'event_status' => $result[0]->event_status,
        ];
    }

    public function getUpcomingPublicEvents()
    {
        return Event::query()
            ->where('status', 'published')
            ->where('visibility', 'public')
            ->where('starts_at', '>=', now())
            ->orderBy('starts_at', 'asc')
            ->paginate(10);
    }

    public function getPublicEventById(int $eventId): Event
    {
        return Event::query()
            ->where('event_id', $eventId)
            ->where('status', 'published')
            ->where('visibility', 'public')
            ->firstOrFail();
    }

    public function updateEvent(User $user, int $eventId, array $data): Event
    {
        return DB::transaction(function () use ($user, $eventId, $data) {

            $this->actorContext->set($user);
            try {
                $event = Event::where('event_id', $eventId)
                    ->firstOrFail();

                if (in_array($event->status, ['cancelled', 'completed', 'archived'])) {
                    throw new \Exception(
                        'This event cannot be updated in its current state.'
                    );
                }

                $event->update([
                    ...$data,
                    'updated_by' => $user->user_id,
                ]);

                return $event->refresh();

            } finally {
                $this->actorContext->set($user);
            }
        });
    }

    public function cancelEventRegistration(
        User $user,
        int $registrationId
    ): array {
        $result = DB::select(
            'CALL sp_cancel_event_registration(?, ?)',
            [
                $registrationId,
                $user->user_id,
            ]
        );

        return [
            'registration_status' => $result[0]->registration_status,
        ];
    }

    public function inviteUser(
        User $user,
        int $eventId,
        int $invitedUserId,
        ?string $message = null
    ): array {
        $result = DB::select(
            'CALL sp_invite_user_to_event(?, ?, ?, ?)',
            [
                $eventId,
                $invitedUserId,
                $user->user_id,
                $message,
            ]
        );

        return [
            'event_invitation_id' => $result[0]->event_invitation_id,
            'invitation_status' => $result[0]->invitation_status,
        ];
    }


    public function respondToInvitation(
        User $user,
        int $invitationId,
        string $response
    ): array {
        $result = DB::select(
            'CALL sp_respond_to_event_invitation(?, ?, ?)',
            [
                $invitationId,
                $user->user_id,
                $response,
            ]
        );

        return [
            'event_invitation_id' => $result[0]->event_invitation_id,
            'invitation_status' => $result[0]->invitation_status,
        ];
    }

    public function getReceivedInvitations(User $user)
    {
        return EventInvitation::with([
            'event',
            'inviter',
        ])
            ->where('invited_user_id', $user->user_id)
            ->orderByDesc('invited_at')
            ->paginate(10);
    }

    public function getSentInvitations(User $user)
    {
        return EventInvitation::with([
            'event',
            'invitedUser',
        ])
            ->where('invited_by', $user->user_id)
            ->orderByDesc('invited_at')
            ->paginate(10);
    }

    public function deleteEvent(User $user, int $eventId): void
    {
        if (!$user->hasPermission('events.manage')) {
            throw new AuthorizationException(
                'You are not authorized to delete events.'
            );
        }

        DB::transaction(function () use ($user, $eventId) {

            // Lock the event to prevent concurrent modifications.
            $event = Event::where('event_id', $eventId)
                ->lockForUpdate()
                ->firstOrFail();

            // Preserve event details in the audit log before deletion.
            DB::table('audit_logs')->insert([
                'actor_user_id' => $user->user_id,
                'action_key' => 'event.deleted',
                'entity_type' => 'events',
                'entity_id' => (string) $event->event_id,
                'before_data' => json_encode($event->toArray()),
                'after_data' => null,
                'created_at' => now(),
            ]);

            // Publish an event for downstream processing.
            DB::table('outbox_events')->insert([
                'event_key' => 'event.deleted:' . $event->event_id,
                'aggregate_type' => 'event',
                'aggregate_id' => (string) $event->event_id,
                'event_payload' => json_encode([
                    'event_id' => $event->event_id,
                    'title' => $event->title,
                    'deleted_by' => $user->user_id,
                ]),
                'status' => 'pending',
                'occurred_at' => now(),
                'available_at' => now(),
            ]);

            // Remove change history because its FK uses ON DELETE RESTRICT.
            DB::table('event_change_logs')
                ->where('event_id', $eventId)
                ->delete();

            // Registrations and invitations cascade-delete.
            // Announcements referencing this event get related_event_id = NULL.
            $event->delete();
        });
    }
}