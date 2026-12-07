<?php

namespace App\Http\Controllers\Api\V1\Discussions;

use App\Http\Controllers\Controller;
use App\Http\Requests\Discussions\ModerateDiscussionContentRequest;
use App\Http\Requests\Discussions\StoreDiscussionPostRequest;
use App\Http\Requests\Discussions\StoreDiscussionThreadRequest;
use App\Http\Requests\Discussions\UpdateDiscussionPostRequest;
use App\Services\Discussions\DiscussionService;
use App\Support\ApiResponse;
use Illuminate\Http\Request;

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

        return ApiResponse::success($result, 'Discussion thread created successfully.', 201);
    }

    /**
     * List general forum threads.
     */
    public function forumThreads()
    {
        return ApiResponse::paginatedPaginator(
            $this->discussionService->getForumThreads(),
            'Forum threads retrieved successfully.',
        );
    }

    /**
     * List discussions belonging to a group.
     */
    public function groupThreads(Request $request, int $groupId)
    {
        return ApiResponse::paginatedPaginator(
            $this->discussionService->getGroupThreads(
                $request->user(),
                $groupId
            ),
            'Group discussions retrieved successfully.',
        );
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

        return ApiResponse::success($result, 'Discussion post created successfully.', 201);
    }

    /**
     * Retrieve posts and replies in a thread.
     */
    public function threadPosts(Request $request, int $threadId)
    {
        return ApiResponse::paginatedPaginator(
            $this->discussionService->getThreadPosts(
                $request->user(),
                $threadId
            ),
            'Discussion posts retrieved successfully.',
        );
    }

    public function updatePost(
        UpdateDiscussionPostRequest $request,
        int $postId
    ) {
        $result = $this->discussionService->updatePost(
            $request->user(),
            $postId,
            $request->validated()
        );

        return ApiResponse::success($result, 'Discussion post updated successfully.');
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

        return ApiResponse::success($result, 'Discussion content moderated successfully.');
    }
}
