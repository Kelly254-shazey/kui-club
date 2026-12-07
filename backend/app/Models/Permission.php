<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

class Permission extends Model
{
    protected $table = 'permissions';

    protected $primaryKey = 'permission_id';

    public $timestamps = false;

    protected $fillable = [
        'permission_key',
        'description',
    ];

    public function roles(): BelongsToMany
    {
        return $this->belongsToMany(
            Role::class,
            'role_permissions', //intermediate table
            'permission_id', //foreignKey in intermediate table
            'role_id', //foreign key in the intermediate table referencing the related model
            'permission_id', //primary key of the current model
            'role_id' //primary key of the related model
        )->withPivot('granted_at');//include the date when a permission was granted to a role
    }
}
