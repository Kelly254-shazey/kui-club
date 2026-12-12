<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Department extends Model
{
    protected $table = 'departments';

    protected $primaryKey = 'department_id';

    public $incrementing = true;

    protected $keyType = 'int';

    //department_user relationship,department has many users
    public function users(): HasMany {
        return $this->hasMany(User::class, 'department_id', 'department_id');
    }
}
