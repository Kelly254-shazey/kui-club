<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class GroupMember extends Model
{
    protected $table = 'group_members';

    protected $primaryKey = 'group_member_id';

    public $timestamps = false;

    protected $fillable = [
        'group_id',
        'user_id',
        'member_role',
        'status',
        'joined_at',
        'left_at',
        'added_by',
    ];

    protected $casts = [
        'joined_at' => 'datetime',
        'left_at' => 'datetime',
    ];

    public function group()
    {
        return $this->belongsTo(
            CodingGroup::class,
            'group_id',
            'group_id'
        );
    }

    public function user()
    {
        return $this->belongsTo(User::class, 'user_id', 'user_id');
    }

    public function addedBy()
    {
        return $this->belongsTo(User::class, 'added_by', 'user_id');
    }
}