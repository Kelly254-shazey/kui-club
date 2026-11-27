<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class GroupJoinRequest extends Model
{
    protected $table = 'group_join_requests';

    protected $primaryKey = 'group_join_request_id';

    public $timestamps = false;

    protected $fillable = [
        'group_id',
        'requester_id',
        'request_message',
        'status',
        'reviewed_by',
        'requested_at',
        'responded_at',
    ];

    protected $casts = [
        'requested_at' => 'datetime',
        'responded_at' => 'datetime',
    ];

    public function group()
    {
        return $this->belongsTo(
            CodingGroup::class,
            'group_id',
            'group_id'
        );
    }

    public function requester()
    {
        return $this->belongsTo(User::class, 'requester_id', 'user_id');
    }

    public function reviewer()
    {
        return $this->belongsTo(User::class, 'reviewed_by', 'user_id');
    }
}