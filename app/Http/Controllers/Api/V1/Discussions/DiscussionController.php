<?php

namespace App\Http\Controllers\Api\V1\Discussions;

use App\Services\Discussions\DiscussionService;
use App\Services\ForumBroadcast;
use Illuminate\Http\Request;
use App\Http\Requests\Discussions\StoreDiscussionThreadRequest;
use App\Http\Requests\Discussions\StoreDiscussionPostRequest;
use App\Http\Controllers\Controller;
use App\Http\Requests\Discussions\ModerateDiscussionContentRequest;


class DiscussionController extends Controller
{
    public function __construct(
        private DiscussionService $discussionService
    ) {}

    /**
     * Create a discussion thread.
     */
    public function storeThread(StoreDiscussionThreadRequest $request)
    {
        $result = $this->discussionService->createThread(
            $request->user(),
            $request->validated()
        );

        if ($request->validated()['thread_type'] === 'forum') {
            app(ForumBroadcast::class)->changed();
        }

        return response()->json([
            'message' => 'Discussion thread created successfully.',
            'data' => $result,
        ], 201);
    }

    /**
     * List general forum threads.
     */
    public function forumThreads()
    {
        return response()->json([
            'message' => 'Forum threads retrieved successfully.',
            'data' => $this->discussionService->getForumThreads(),
        ]);
    }

    /**
     * List discussions belonging to a group.
     */
    public function groupThreads(Request $request, int $groupId)
    {
        return response()->json([
            'message' => 'Group discussions retrieved successfully.',
            'data' => $this->discussionService->getGroupThreads(
                $request->user(),
                $groupId
            ),
        ]);
    }

    /**
     * Create a post or reply.
     */
    public function storePost(
        StoreDiscussionPostRequest $request,
        int $threadId
    ) {
        $result = $this->discussionService->createPost(
            $request->user(),
            $threadId,
            $request->validated()
        );

        if ($result['thread_type'] === 'forum') {
            app(ForumBroadcast::class)->changed();
        }

        unset($result['thread_type']);

        return response()->json([
            'message' => 'Discussion post created successfully.',
            'data' => $result,
        ], 201);
    }

    /**
     * Retrieve posts and replies in a thread.
     */
    public function threadPosts(Request $request, int $threadId)
    {
        return response()->json([
            'message' => 'Discussion posts retrieved successfully.',
            'data' => $this->discussionService->getThreadPosts(
                $request->user(),
                $threadId
            ),
        ]);
    }

    public function updatePost(
        \App\Http\Requests\Discussions\UpdateDiscussionPostRequest $request,
        int $postId
    ) {
        $result = $this->discussionService->updatePost(
            $request->user(),
            $postId,
            $request->validated()
        );

        return response()->json([
            'message' => 'Discussion post updated successfully.',
            'data' => $result,
        ]);
    }


    public function moderateContent(
        ModerateDiscussionContentRequest $request,
        int $contentId
    ) {
        $result = $this->discussionService->moderateContent(
            $request->user(),
            $contentId,
            $request->validated()
        );

        return response()->json([
            'message' => 'Discussion content moderated successfully.',
            'data' => $result,
        ]);
    }

}
