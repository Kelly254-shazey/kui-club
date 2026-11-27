<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Support\Facades\DB;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable
{
    use HasApiTokens, HasFactory, Notifiable;

    protected $table = 'users';

    protected $primaryKey = 'user_id';

    public $incrementing = true;

    protected $keyType = 'int';

    protected $hidden = ['password_hash'];

    protected $fillable = [
        'registration_no',
        'email',
        'password_hash',
        'first_name',
        'last_name',
        'display_name',
        'department_id',
    ];

    /*tells Laravel that the user's password hash
     is stored in the password_hash column
    instead of the normal password column name
    */
    public function getAuthPasswordName(): string
    {
        return 'password_hash';
    }

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'created_at' => 'datetime',
            'updated_at' => 'datetime',
            'manual_approval_required' => 'boolean',
        ];
    }

    // user_department relationship
    public function department(): BelongsTo
    {
        return $this->belongsTo(Department::class, 'department_id', 'department_id');
    }

    //
    public function preferences(): HasOne
    {
        return $this->hasOne(
            UserPreference::class,
            'user_id',
            'user_id'
        );
    }

    public function profile(): HasOne
    {
        return $this->hasOne(
            UserProfile::class,
            'user_id',
            'user_id'
        );
    }

    public function contentItems(): HasMany
    {
        return $this->hasMany(
            ContentItem::class,
            'owner_id',
            'user_id'
        );
    }

    public function userRoles(): HasMany
    {
        return $this->hasMany(UserRole::class, 'user_id', 'user_id');
    }

    /*Accesses the database view
    that checks permissions belonging to this user.
    */
    public function hasPermission(string $permission): bool
    {
        return DB::table('v_user_effective_permissions')
            ->where('user_id', $this->user_id)
            ->where('permission_key', $permission)
            ->exists();
    }

    public function receivedEventInvitations(): HasMany
    {
        return $this->hasMany(
            EventInvitation::class,
            'invited_user_id',
            'user_id'
        );
    }

    public function sentEventInvitations(): HasMany
    {
        return $this->hasMany(
            EventInvitation::class,
            'invited_by',
            'user_id'
        );
    }
}
