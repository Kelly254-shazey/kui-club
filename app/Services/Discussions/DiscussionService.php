<?php

namespace App\Services\Discussions;

use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Support\Carbon;

class DiscussionService
{
    /**
     * Create a general forum thread or group discussion thread.
     */
    public function createThread(User $user, array $data): array
    {
        $groupId = $data['group_id'] ?? null;
        $threadType = $data['thread_type'];

        if ($threadType === 'group') {
            $this->ensureGroupMember($user, $groupId);
        }

        $contentId = DB::transaction(function () use ($user, $data, $groupId, $threadType) {

            $visibility = $threadType === 'group' ? 'group' : 'public';

            $contentId = DB::table('content_items')->insertGetId([
                'owner_id' => $user->user_id,
                'content_type' => 'discussion_thread',
                'lifecycle_status' => 'draft',
                'visibility' => $visibility,
                'title_search' => $data['thread_title'],
                'created_at' => now(),
                'updated_at' => now(),
            ]);

            DB::table('discussion_threads')->insert([
                'content_id' => $contentId,
                'thread_type' => $threadType,
                'group_id' => $groupId,
                'project_id' => null,
                'thread_title' => $data['thread_title'],
                'thread_description' => $data['thread_description'] ?? null,
                'is_pinned' => false,
                'locked_at' => null,
            ]);

            return $contentId;
        });

        // This procedure manages its own transaction.
        DB::select('CALL sp_request_content_publication(?, ?)', [
            $contentId,
            $user->user_id,
        ]);

        return [
            'thread_id' => $contentId,
            'publication_requested' => true,
        ];
    }

    /**
     * Retrieve public forum threads.
     */
    public function getForumThreads()
    {
        return DB::table('discussion_threads as dt')
            ->join('content_items as ci', 'ci.content_id', '=', 'dt.content_id')
            ->join('users as u', 'u.user_id', '=', 'ci.owner_id')
            ->where('dt.thread_type', 'forum')
            ->where('ci.lifecycle_status', 'published')
            ->where('ci.visibility', 'public')
            ->whereNull('ci.deleted_at')
            ->select([
                'dt.content_id as thread_id',
                'dt.thread_title',
                'dt.thread_description',
                'dt.is_pinned',
                'ci.owner_id',
                'u.display_name as author',
                'ci.published_at',
            ])
            ->orderByDesc('dt.is_pinned')
            ->orderByDesc('ci.published_at')
            ->paginate(15);
    }

    /**
     * Retrieve discussions belonging to a group.
     */
    public function getGroupThreads(User $user, int $groupId)
    {
        $this->ensureGroupMember($user, $groupId);

        return DB::table('discussion_threads as dt')
            ->join('content_items as ci', 'ci.content_id', '=', 'dt.content_id')
            ->join('users as u', 'u.user_id', '=', 'ci.owner_id')
            ->where('dt.group_id', $groupId)
            ->where('ci.lifecycle_status', 'published')
            ->whereNull('ci.deleted_at')
            ->select([
                'dt.content_id as thread_id',
                'dt.thread_title',
                'dt.thread_description',
                'dt.is_pinned',
                'dt.locked_at',
                'ci.owner_id',
                'u.display_name as author',
                'ci.published_at',
            ])
            ->orderByDesc('dt.is_pinned')
            ->orderByDesc('ci.published_at')
            ->paginate(15);
    }

    /**
     * Create a post or reply.
     */
    public function createPost(User $user, int $threadId, array $data): array
    {
        $thread = DB::table('discussion_threads as dt')
            ->join('content_items as ci', 'ci.content_id', '=', 'dt.content_id')
            ->where('dt.content_id', $threadId)
            ->where('ci.lifecycle_status', 'published')
            ->whereNull('ci.deleted_at')
            ->select('dt.*', 'ci.visibility')
            ->first();

        if (!$thread) {
            throw new ModelNotFoundException('Discussion thread not found.');
        }

        if ($thread->locked_at !== null) {
            throw new AuthorizationException('This discussion thread is locked.');
        }

        $this->ensureThreadAccess($user, $thread);

        $parentPostId = $data['parent_post_id'] ?? null;

        if ($parentPostId !== null) {
            $parentExists = DB::table('discussion_posts')
                ->where('content_id', $parentPostId)
                ->where('thread_id', $threadId)
                ->exists();

            if (!$parentExists) {
                throw new ModelNotFoundException(
                    'Parent post does not belong to this discussion.'
                );
            }
        }

        $contentId = DB::transaction(function () use (
            $user,
            $threadId,
            $thread,
            $data,
            $parentPostId
        ) {
            $contentId = DB::table('content_items')->insertGetId([
                'owner_id' => $user->user_id,
                'content_type' => 'discussion_post',
                'lifecycle_status' => 'draft',
                'visibility' => $thread->visibility,
                'title_search' => null,
                'created_at' => now(),
                'updated_at' => now(),
            ]);

            DB::table('discussion_posts')->insert([
                'content_id' => $contentId,
                'thread_id' => $threadId,
                'parent_post_id' => $parentPostId,
                'post_body' => $data['post_body'],
                'edited_at' => null,
            ]);

            return $contentId;
        });

        // Publish using the database's approved workflow.
        DB::select('CALL sp_request_content_publication(?, ?)', [
            $contentId,
            $user->user_id,
        ]);

        return [
            'post_id' => $contentId,
            'thread_id' => $threadId,
            'thread_type' => $thread->thread_type,
            'publication_requested' => true,
        ];
    }

    /**
     * Retrieve published posts and replies in a thread.
     */
    public function getThreadPosts(User $user, int $threadId)
    {   


        $thread = DB::table('discussion_threads as dt')
            ->join('content_items as ci', 'ci.content_id', '=', 'dt.content_id')
            ->where('dt.content_id', $threadId)
            ->where('ci.lifecycle_status', 'published')
            ->whereNull('ci.deleted_at')
            ->select('dt.*', 'ci.visibility')
            ->first();

        if (! $thread) {
            throw new ModelNotFoundException('Discussion thread not found.');
        }

        $this->ensureThreadAccess($user, $thread);

        return DB::table('discussion_posts as dp')
            ->join('content_items as ci', 'ci.content_id', '=', 'dp.content_id')
            ->join('users as u', 'u.user_id', '=', 'ci.owner_id')
            ->where('dp.thread_id', $threadId)
            ->where('ci.lifecycle_status', 'published')
            ->where('ci.visibility', $thread->visibility)
            ->whereNull('ci.deleted_at')
            ->select([
                'dp.content_id as post_id',
                'dp.parent_post_id',
                'dp.post_body',
                'dp.edited_at',
                'ci.owner_id',
                'u.display_name as author',
                'ci.published_at',
            ])
            ->orderBy('ci.published_at')
            ->paginate(20);
    }

    private function ensureThreadAccess(User $user, object $thread): void
    {
        if ($thread->thread_type === 'group' && $thread->visibility === 'group' && $thread->group_id !== null) {
            $this->ensureGroupMember($user, $thread->group_id);

            return;
        }

        if ($thread->thread_type !== 'forum' || $thread->visibility !== 'public') {
            throw new ModelNotFoundException('Discussion thread not found.');
        }
    }

    /**
     * Ensure that a user is an active member of a group.
     */
    private function ensureGroupMember(User $user, int $groupId): void
    {
        $isMember = DB::table('group_members')
            ->where('group_id', $groupId)
            ->where('user_id', $user->user_id)
            ->where('status', 'active')
            ->exists();

        if (!$isMember) {
            throw new AuthorizationException(
                'You must be an active group member to access this discussion.'
            );
        }
    }


    public function updatePost(
        User $user,
        int $postId,
        array $data
    ): array {
        $post = DB::table('discussion_posts as dp')
            ->join('content_items as ci', 'ci.content_id', '=', 'dp.content_id')
            ->join('discussion_threads as dt', 'dt.content_id', '=', 'dp.thread_id')
            ->where('dp.content_id', $postId)
            ->select([
                'dp.content_id',
                'dp.thread_id',
                'ci.owner_id',
                'dt.group_id',
                'dt.thread_type',
                'dt.locked_at',
            ])
            ->first();

        if (!$post) {
            throw new ModelNotFoundException('Discussion post not found.');
        }

        if ((int) $post->owner_id !== (int) $user->user_id) {
            throw new AuthorizationException(
                'You can only edit your own discussion posts.'
            );
        }

        if ($post->locked_at !== null) {
            throw new AuthorizationException(
                'Posts in this discussion thread cannot be edited because the thread is locked.'
            );
        }

        if ($post->thread_type === 'group') {
            $this->ensureGroupMember($user, $post->group_id);
        }

        return DB::transaction(function () use ($postId, $data) {
            $post = DB::table('discussion_posts')
                ->where('content_id', $postId)
                ->lockForUpdate()
                ->first();

            if (!$post) {
                throw new ModelNotFoundException('Discussion post not found.');
            }

            DB::table('discussion_posts')
                ->where('content_id', $postId)
                ->update([
                    'post_body' => $data['post_body'],
                    'edited_at' => now(),
                ]);

            DB::table('content_items')
                ->where('content_id', $postId)
                ->update([
                    'updated_at' => now(),
                ]);

            return [
                'post_id' => $postId,
                'thread_id' => $post->thread_id,
                'edited' => true,
            ];
        });
    }


    public function moderateContent(
        User $user,
        int $contentId,
        array $data
    ): array {
        // Only allow moderation of discussion threads and posts
        // through this service.
        $content = DB::table('content_items')
            ->where('content_id', $contentId)
            ->whereIn('content_type', [
                'discussion_thread',
                'discussion_post',
            ])
            ->first();

        if (!$content) {
            throw new ModelNotFoundException(
                'Discussion content not found.'
            );
        }

        // The stored procedure handles permission checks,
        // lifecycle changes, moderation records and reports.
        $result = DB::select(
            'CALL sp_moderate_content(?, ?, ?, ?, ?)',
            [
                $contentId,
                $data['report_id'] ?? null,
                $user->user_id,
                $data['action'],
                $data['notes'] ?? null,
            ]
        );

        if (empty($result)) {
            throw new \RuntimeException(
                'The moderation procedure returned no result.'
            );
        }

        return [
            'content_id' => $result[0]->content_id,
            'lifecycle_status' => $result[0]->lifecycle_status,
            'action' => $data['action'],
        ];
    }


}
