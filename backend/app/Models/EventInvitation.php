<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;


class EventInvitation extends Model
{
    protected $table = 'event_invitations';

    protected $primaryKey = 'event_invitation_id';

    public $timestamps = false;

    protected $fillable = [
        'event_id',
        'invited_user_id',
        'invited_by',
        'invitation_message',
        'status',
        'invited_at',
        'responded_at',
    ];

    protected $casts = [
        'invited_at' => 'datetime',
        'responded_at' => 'datetime',
    ];

    public function event(): BelongsTo
    {
        return $this->belongsTo(
            Event::class,
            'event_id',
            'event_id'
        );
    }

    public function invitedUser(): BelongsTo
    {
        return $this->belongsTo(
            User::class,
            'invited_user_id',
            'user_id'
        );
    }

    public function inviter(): BelongsTo
    {
        return $this->belongsTo(
            User::class,
            'invited_by',
            'user_id'
        );
    }

    public function invitations(): HasMany
    {
        return $this->hasMany(
            EventInvitation::class,
            'event_id',
            'event_id'
        );
    }
}