<?php

namespace App\Http\Controllers\Api\V1\Events;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Services\Events\EventService;
use App\Http\Requests\Events\EventRequest;
use App\Http\Requests\Events\EventUpdateRequest;
use App\Models\Event;
use App\Http\Requests\Events\EventInviteRequest;

use Illuminate\Validation\ValidationException;

class EventController extends Controller
{

    public function __construct(
        private EventService $eventService
    ) {}

    public function index()
    {
        $events = $this->eventService->getUpcomingPublicEvents();

        return response()->json([
            'message' => 'Events retrieved successfully.',
            'data' => $events,
        ], 200);
    }

    //get a single event details
    public function show(int $eventId)
    {
        $event = $this->eventService->getPublicEventById($eventId);

        return response()->json([
            'message' => 'Event retrieved successfully.',
            'data' => $event,
        ], 200);
    }

    public function store(EventRequest $request)
    {
        $validated = $request->validated();

        $event = $this->eventService->createEvent(
            $request->user(),
            $validated
        );

        return response()->json([
            'message' => 'Event created successfully.',
            'data' => $event,
        ], 201);
    }

    public function register(Request $request, int $eventId)
    {
        $result = $this->eventService->registerForEvent(
            $request->user(),
            $eventId
        );

        return response()->json([
            'message' => 'Event registration successful.',
            'data' => $result,
        ], 201);
    }

    public function publish(Request $request, int $eventId)
    {
        $result = $this->eventService->publishEvent(
            $request->user(),
            $eventId
        );

        return response()->json([
            'message' => 'Event published successfully.',
            'data' => $result,
        ], 200);
    }

    public function cancel(Request $request, int $eventId)
    {
        $validated = $request->validate([
            'reason' => ['required', 'string', 'max:1000'],
        ]);

        $result = $this->eventService->cancelEvent(
            $request->user(),
            $eventId,
            $validated['reason']
        );

        return response()->json([
            'message' => 'Event cancelled successfully.',
            'data' => $result,
        ], 200);
    }

    public function update(EventUpdateRequest $request, int $eventId)
    {
        $validated = $request->validated();

        $currentEvent = Event::findOrFail($eventId);

        $startsAt = $validated['starts_at'] ?? $currentEvent->starts_at;
        $endsAt = $validated['ends_at'] ?? $currentEvent->ends_at;

        if (strtotime($endsAt) <= strtotime($startsAt)) {
            throw ValidationException::withMessages([
                'ends_at' => ['The event end time must be after its start time.'],
            ]);
        }

        $event = $this->eventService->updateEvent(
            $request->user(),
            $eventId,
            $validated
        );

        return response()->json([
            'message' => 'Event updated successfully.',
            'data' => $event,
        ], 200);
    }

    //Cancel event registration
    public function cancelRegistration(Request $request, int $registrationId)
    {
        $result = $this->eventService->cancelEventRegistration(
            $request->user(),
            $registrationId
        );

        return response()->json([
            'message' => 'Event registration cancelled successfully.',
            'data' => $result,
        ], 200);
    }

    public function inviteUser(EventInviteRequest $request, int $eventId)
    {
        $validated = $request->validated();

        $result = $this->eventService->inviteUser(
            $request->user(),
            $eventId,
            $validated['invited_user_id'],
            $validated['invitation_message'] ?? null
        );

        return response()->json([
            'message' => 'Invitation sent successfully.',
            'data' => $result,
        ], 201);
    }

    public function respondToInvitation(
        Request $request,
        int $invitationId
    ) {
        $validated = $request->validate([
            'response' => [
                'required',
                'string',
                'in:accept,decline',
            ],
        ]);

        $result = $this->eventService->respondToInvitation(
            $request->user(),
            $invitationId,
            $validated['response']
        );

        return response()->json([
            'message' => 'Invitation response submitted successfully.',
            'data' => $result,
        ]);
    }
    
    //get received invitations
    public function myInvitations(Request $request)
    {
        $invitations = $this->eventService->getReceivedInvitations(
            $request->user()
        );

        return response()->json([
            'message' => 'Your event invitations retrieved successfully.',
            'data' => $invitations,
        ]);
    }

    //get sent invitations
    public function sentInvitations(Request $request)
    {
        $invitations = $this->eventService->getSentInvitations(
            $request->user()
        );

        return response()->json([
            'message' => 'Sent event invitations retrieved successfully.',
            'data' => $invitations,
        ]);
    }

    public function destroy(Request $request, int $eventId)
    {
        $this->eventService->deleteEvent($request->user(), $eventId);

        return response()->json([
            'message' => 'Event permanently deleted successfully.',
        ]);
    }
}
