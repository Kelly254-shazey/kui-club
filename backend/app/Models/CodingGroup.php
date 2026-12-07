<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class CodingGroup extends Model
{
    protected $table = 'coding_groups';

    protected $primaryKey = 'group_id';

    protected $fillable = [
        'created_by',
        'leader_id',
        'group_name',
        'slug',
        'objective',
        'description',
        'team_size_limit',
        'status',
        'visibility',
    ];

    public function creator()
    {
        return $this->belongsTo(User::class, 'created_by', 'user_id');
    }

    public function leader()
    {
        return $this->belongsTo(User::class, 'leader_id', 'user_id');
    }

    public function members()
    {
        return $this->hasMany(GroupMember::class, 'group_id', 'group_id');
    }

    public function activeMembers()
    {
        return $this->hasMany(GroupMember::class, 'group_id', 'group_id')
            ->where('status', 'active');
    }

    public function joinRequests()
    {
        return $this->hasMany(
            GroupJoinRequest::class,
            'group_id',
            'group_id'
        );
    }

    public function requiredSkills()
    {
        return $this->hasMany(
            GroupRequiredSkill::class,
            'group_id',
            'group_id'
        );
    }

    public function technologies()
    {
        return $this->hasMany(
            GroupTechnology::class,
            'group_id',
            'group_id'
        );
    }

    public function discussionThreads()
    {
        return $this->hasMany(
            DiscussionThread::class,
            'group_id',
            'group_id'
        );
    }
}