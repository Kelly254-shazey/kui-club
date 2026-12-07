<?php

namespace App\Http\Controllers\Api\V1\Events;

use App\Http\Controllers\Controller;
use App\Http\Requests\Events\EventInviteRequest;
use App\Http\Requests\Events\EventRequest;
use App\Http\Requests\Events\EventUpdateRequest;
use App\Models\Event;
use App\Services\Events\EventService;
use App\Support\ApiResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

class EventController extends Controller
{
    public function __construct(
        private EventService $eventService
    ) {}

    public function index()
    {
        $events = $this->eventService->getUpcomingPublicEvents();

        return ApiResponse::paginatedPaginator($events, 'Events retrieved successfully.');
    }

    // get a single event details
    public function show(int $eventId)
    {
        $event = $this->eventService->getPublicEventById($eventId);

        return ApiResponse::success($event, 'Event retrieved successfully.');
    }

    public function store(EventRequest $request)
    {
        $validated = $request->validated();

        $event = $this->eventService->createEvent(
            $request->user(),
            $validated
        );

        return ApiResponse::success($event, 'Event created successfully.', 201);
    }

    public function register(Request $request, int $eventId)
    {
        $result = $this->eventService->registerForEvent(
            $request->user(),
            $eventId
        );

        return ApiResponse::success($result, 'Event registration successful.', 201);
    }

    public function publish(Request $request, int $eventId)
    {
        $result = $this->eventService->publishEvent(
            $request->user(),
            $eventId
        );

        return ApiResponse::success($result, 'Event published successfully.');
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

        return ApiResponse::success($result, 'Event cancelled successfully.');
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

        return ApiResponse::success($event, 'Event updated successfully.');
    }

    // Cancel event registration
    public function cancelRegistration(Request $request, int $registrationId)
    {
        $result = $this->eventService->cancelEventRegistration(
            $request->user(),
            $registrationId
        );

        return ApiResponse::success($result, 'Event registration cancelled successfully.');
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

        return ApiResponse::success($result, 'Invitation sent successfully.', 201);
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

        return ApiResponse::success($result, 'Invitation response submitted successfully.');
    }

    // get received invitations
    public function myInvitations(Request $request)
    {
        $invitations = $this->eventService->getReceivedInvitations(
            $request->user()
        );

        return ApiResponse::success($invitations, 'Your event invitations retrieved successfully.');
    }

    // get sent invitations
    public function sentInvitations(Request $request)
    {
        $invitations = $this->eventService->getSentInvitations(
            $request->user()
        );

        return ApiResponse::success($invitations, 'Sent event invitations retrieved successfully.');
    }

    public function destroy(Request $request, int $eventId)
    {
        $this->eventService->deleteEvent($request->user(), $eventId);

        return ApiResponse::success(null, 'Event permanently deleted successfully.');
    }
}
