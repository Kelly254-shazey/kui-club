<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class UserProfile extends Model
{
    protected $table = 'user_profiles';

    protected $primaryKey = 'user_id';

    public $incrementing = false;

    protected $keyType = 'int';

    const CREATED_AT = null;

    protected $fillable = [
        'bio',
        'avatar_storage_key',
        'website_url',
        'github_url',
        'linkedin_url',
        'portfolio_url',
        'interests',
    ];

    protected function casts(): array
    {
        return [
            'interests' => 'array',
            'updated_at' => 'datetime',
        ];
    }
    //user_profile-user relationship
    public function user(): BelongsTo
    {
        return $this->belongsTo(
            User::class, //related
            'user_id', //foreignKey
            'user_id' //ownerKey
        ); 
    }

}
