<?php

namespace Tests\Feature;

use App\Services\Membership\PaymentWebhookHandler;
use App\Services\Membership\PaymentWebhookVerificationException;
use App\Services\Membership\PaymentStillProcessingException;
use PHPUnit\Framework\MockObject\MockObject;
use Tests\TestCase;

class MembershipPaymentWebhookControllerTest extends TestCase
{
    private MockObject $handler;

    protected function setUp(): void
    {
        parent::setUp();

        $this->handler = $this->createMock(PaymentWebhookHandler::class);

        $this->app->instance(
            PaymentWebhookHandler::class,
            $this->handler
        );
    }

    public function test_it_rejects_empty_payload(): void
    {
        $this->handler->expects($this->never())
            ->method('handle');

        $response = $this->postJson(
            '/api/v1/membership/payments/webhook',
            []
        );

        $response->assertStatus(400)
            ->assertJson([
                'message' => 'Invalid webhook payload.',
            ]);
    }

    public function test_it_returns_401_for_verification_failure(): void
    {
        $this->handler->expects($this->once())
            ->method('handle')
            ->willThrowException(
                new PaymentWebhookVerificationException(
                    'Verification failed.'
                )
            );

        $response = $this->postJson(
            '/api/v1/membership/payments/webhook',
            ['response' => ['Status' => 'INVALID']]
        );

        $response->assertStatus(401)
            ->assertJson([
                'message' => 'Webhook verification failed.',
            ]);
    }

    public function test_it_returns_503_when_payment_is_still_processing(): void
    {
        $this->handler->expects($this->once())
            ->method('handle')
            ->willThrowException(
                new PaymentStillProcessingException(
                    'Payment is still queued.'
                )
            );

        $response = $this->postJson(
            '/api/v1/membership/payments/webhook',
            ['response' => ['Status' => 'QUEUED']]
        );

        $response->assertStatus(503)
            ->assertJson([
                'message' => 'Payment is still being processed.',
            ]);
    }

    public function test_it_returns_200_when_webhook_is_processed(): void
    {
        $this->handler->expects($this->once())
            ->method('handle')
            ->willReturn([
                'result_status' => 'membership_activated',
            ]);

        $response = $this->postJson(
            '/api/v1/membership/payments/webhook',
            ['response' => ['Status' => 'SUCCESS']]
        );

        $response->assertStatus(200)
            ->assertJson([
                'message' => 'Webhook processed.',
                'data' => [
                    'result_status' => 'membership_activated',
                ],
            ]);
    }

    public function test_it_returns_200_when_verified_failure_is_recorded(): void
    {
        $this->handler->expects($this->once())
            ->method('handle')
            ->willReturn([
                'result_status' => 'payment_failed',
            ]);

        $response = $this->postJson(
            '/api/v1/membership/payments/webhook',
            ['response' => ['Status' => 'FAILED']]
        );

        $response->assertStatus(200)
            ->assertJson([
                'message' => 'Webhook processed.',
                'data' => [
                    'result_status' => 'payment_failed',
                ],
            ]);
    }

    public function test_it_acknowledges_duplicate_webhook_events(): void
    {
        $this->handler->expects($this->once())
            ->method('handle')
            ->willReturn([
                'result_status' => 'duplicate_event',
            ]);

        $response = $this->postJson(
            '/api/v1/membership/payments/webhook',
            ['response' => ['Status' => 'SUCCESS']]
        );

        $response->assertStatus(200)
            ->assertJson([
                'message' => 'Webhook processed.',
                'data' => [
                    'result_status' => 'duplicate_event',
                ],
            ]);
    }
}
