<?php

namespace Tests\Feature;

use App\Services\Membership\MembershipPaymentVerificationService;
use App\Services\Membership\PaymentWebhookHandler;
use App\Services\Membership\PaymentWebhookVerificationException;
use App\Services\Membership\PaymentWebhookVerifierInterface;
use App\Services\Membership\VerifiedPaymentData;
use App\Services\Membership\VerifiedPaymentFailureData;
use PHPUnit\Framework\TestCase;

class PaymentWebhookHandlerTest extends TestCase
{
    public function test_it_processes_verified_successful_payments(): void
    {
        $payment = new VerifiedPaymentData(
            paymentTransactionId: 100,
            providerName: 'payhero',
            providerEventId: 'RECEIPT-001',
            providerReference: 'PH-REF-001',
            amount: '30.00',
            currency: 'KES',
            payloadSha256: str_repeat('a', 64),
        );

        $verifier = $this->createMock(
            PaymentWebhookVerifierInterface::class
        );

        $service = $this->createMock(
            MembershipPaymentVerificationService::class
        );

        $verifier->expects($this->once())
            ->method('verify')
            ->willReturn($payment);

        $service->expects($this->once())
            ->method('processVerifiedPayment')
            ->with($payment)
            ->willReturn(['result_status' => 'membership_activated']);

        $handler = new PaymentWebhookHandler($verifier, $service);

        $result = $handler->handle([], []);

        $this->assertSame(
            'membership_activated',
            $result['result_status']
        );
    }

    public function test_it_processes_verified_failed_payments(): void
    {
        $failure = new VerifiedPaymentFailureData(
            paymentTransactionId: 101,
            providerName: 'payhero',
            providerEventId: 'FAILURE-EVENT-001',
            providerReference: 'PH-REF-002',
            failureCode: 'PAYHERO_1032',
            failureMessage: 'Payment cancelled by customer.',
            payloadSha256: str_repeat('b', 64),
        );

        $verifier = $this->createMock(
            PaymentWebhookVerifierInterface::class
        );

        $service = $this->createMock(
            MembershipPaymentVerificationService::class
        );

        $verifier->expects($this->once())
            ->method('verify')
            ->willReturn($failure);

        $service->expects($this->once())
            ->method('processVerifiedFailure')
            ->with(
                101,
                'payhero',
                'FAILURE-EVENT-001',
                'PH-REF-002',
                'PAYHERO_1032',
                'Payment cancelled by customer.',
                str_repeat('b', 64),
            )
            ->willReturn(['result_status' => 'payment_failed']);

        $handler = new PaymentWebhookHandler($verifier, $service);

        $result = $handler->handle([], []);

        $this->assertSame(
            'payment_failed',
            $result['result_status']
        );
    }

    public function test_it_does_not_process_unverified_callbacks(): void
    {
        $verifier = $this->createMock(
            PaymentWebhookVerifierInterface::class
        );

        $service = $this->createMock(
            MembershipPaymentVerificationService::class
        );

        $verifier->expects($this->once())
            ->method('verify')
            ->willThrowException(
                new PaymentWebhookVerificationException(
                    'Payment verification failed.'
                )
            );

        $service->expects($this->never())
            ->method('processVerifiedPayment');

        $service->expects($this->never())
            ->method('processVerifiedFailure');

        $handler = new PaymentWebhookHandler($verifier, $service);

        $this->expectException(
            PaymentWebhookVerificationException::class
        );

        $handler->handle([], []);
    }
}
