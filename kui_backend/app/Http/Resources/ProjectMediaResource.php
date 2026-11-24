<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ProjectMediaResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->project_media_id,
            'project_id' => $this->project_id,
            'caption' => $this->caption,
            'sort_order' => $this->sort_order,
            'created_at' => $this->created_at,

            'attachment' => [
                'id' => $this->attachment->attachment_id,
                'original_filename' => $this->attachment->original_filename,
                'mime_type' => $this->attachment->mime_type,
                'file_extension' => $this->attachment->file_extension,
                'byte_size' => $this->attachment->byte_size,
                'media_role' => $this->attachment->media_role,
            ],
        ];
    }
}
