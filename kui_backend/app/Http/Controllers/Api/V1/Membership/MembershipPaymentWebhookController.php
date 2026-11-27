<?php

namespace App\Http\Controllers\Api\V1\Membership;

use App\Http\Controllers\Controller;
use App\Services\Membership\PaymentWebhookHandler;
use App\Services\Membership\PaymentWebhookVerificationException;
use App\Services\Membership\PaymentStillProcessingException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class MembershipPaymentWebhookController extends Controller
{
    public function __construct(
        private PaymentWebhookHandler $handler
    ) {}

    public function handle(Request $request): JsonResponse
    {
        $payload = $request->json()->all();

        if (empty($payload)) {
            return response()->json([
                'message' => 'Invalid webhook payload.',
            ], 400);
        }

        try {
            $result = $this->handler->handle(
                $payload,
                $request->headers->all()
            );

            return response()->json([
                'message' => 'Webhook processed.',
                'data' => $result,
            ], 200);

        } catch (PaymentStillProcessingException $exception) {
            return response()->json([
                'message' => 'Payment is still being processed.',
            ], 503);

        } catch (PaymentWebhookVerificationException $exception) {
            return response()->json([
                'message' => 'Webhook verification failed.',
            ], 401);
        }
    }
}
