<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ProjectResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->content_id,
            'title' => $this->project_title,
            'short_description' => $this->short_description,
            'full_description' => $this->full_description,
            'source_code_url' => $this->source_code_url,
            'demonstration_url' => $this->demonstration_url,

            'collaboration_open' => $this->collaboration_open,
            'seeking_testers' => $this->seeking_testers,
            'project_status' => $this->project_status,

            'owner' => [
                'id' => $this->whenLoaded(//
                    'contentItem',
                    fn () => $this->contentItem->owner->user_id
                ),
                'display_name' => $this->whenLoaded(
                    'contentItem',
                    fn () => $this->contentItem->owner->display_name
                ),
            ],

            'technologies' => $this->whenLoaded('technologies', function () {
                return $this->technologies->map(fn ($technology) => [
                    'id' => $technology->technology_id,
                    'name' => $technology->technology_name,
                    'category' => $technology->technology_category,
                    'proficiency_note' => $technology->pivot->proficiency_note,
                ]);
            }),

            'created_at' => $this->whenLoaded(
                'contentItem',
                fn () => $this->contentItem->created_at
            ),

            'media' => $this->whenLoaded('media', function () {
                return $this->media->map(fn ($item) => [
                    'id' => $item->project_media_id,
                    'caption' => $item->caption,
                    'sort_order' => $item->sort_order,
                    'attachment' => [
                        'id' => $item->attachment->attachment_id,
                        'filename' => $item->attachment->original_filename,
                        'mime_type' => $item->attachment->mime_type,
                        'size' => $item->attachment->byte_size,
                    ],
                ]);
            }),
        ];
    }
}
