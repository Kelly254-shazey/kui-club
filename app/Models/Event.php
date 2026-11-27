<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Event extends Model
{
    protected $table = 'events';

    protected $primaryKey = 'event_id';

    protected $fillable = [
        'created_by',
        'updated_by',
        'title',
        'description',
        'event_type',
        'starts_at',
        'ends_at',
        'venue',
        'meeting_url',
        'organizer_name',
        'status',
        'visibility',
        'registration_enabled',
        'capacity',
        'registration_opens_at',
        'registration_closes_at',
        'published_at',
        'cancelled_at',
        'cancellation_reason',
    ];

    protected function casts(): array
    {
        return [
            'starts_at' => 'datetime',
            'ends_at' => 'datetime',
            'registration_opens_at' => 'datetime',
            'registration_closes_at' => 'datetime',
            'published_at' => 'datetime',
            'cancelled_at' => 'datetime',
            'registration_enabled' => 'boolean',
            'capacity' => 'integer',
        ];
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by', 'user_id');
    }

    public function updater(): BelongsTo
    {
        return $this->belongsTo(User::class, 'updated_by', 'user_id');
    }

    public function registrations(): HasMany
    {
        return $this->hasMany(EventRegistration::class, 'event_id', 'event_id');
    }

    public function invitations(): HasMany
    {
        return $this->hasMany(EventInvitation::class, 'event_id', 'event_id');
    }

    public function changeLogs(): HasMany
    {
        return $this->hasMany(EventChangeLog::class, 'event_id', 'event_id');
    }

    public function announcements(): HasMany
    {
        return $this->hasMany(Announcement::class, 'related_event_id', 'event_id');
    }
}