
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>KUI Club Password Reset</title>
</head>

<body style="margin: 0; padding: 0; background-color: #f4f6f8; font-family: Arial, sans-serif;">

    <table width="100%" cellpadding="0" cellspacing="0" style="padding: 30px 10px;">
        <tr>
            <td align="center">

                <table width="600" cellpadding="0" cellspacing="0"
                       style="max-width: 600px; width: 100%; background-color: #ffffff;
                              border-radius: 8px; overflow: hidden;">

                    <!-- Header -->
                    <tr>
                        <td style="background-color: #1f2937; padding: 25px; text-align: center;">
                            <h1 style="color: #ffffff; margin: 0; font-size: 24px;">
                                KUI CLUB
                            </h1>
                        </td>
                    </tr>

                    <!-- Email Content -->
                    <tr>
                        <td style="padding: 30px; color: #374151;">

                            <h2 style="margin-top: 0; color: #111827;">
                                Reset your password
                            </h2>

                            <p style="font-size: 15px; line-height: 1.6;">
                                Hello {{ $firstName }},
                            </p>

                            <p style="font-size: 15px; line-height: 1.6;">
                                We received a request to reset your KUI Club account password.
                                Click the button below to choose a new password.
                            </p>

                            <!-- Reset Button -->
                            <p style="text-align: center; margin: 30px 0;">
                                <a href="{{ $resetUrl }}"
                                   style="display: inline-block; background-color: #2563eb;
                                          color: #ffffff; text-decoration: none;
                                          padding: 14px 28px; border-radius: 5px;
                                          font-weight: bold; font-size: 15px;">
                                    Reset Password
                                </a>
                            </p>

                            <p style="font-size: 14px; line-height: 1.6;">
                                This password reset link will expire in
                                <strong>60 minutes</strong> and can only be used once.
                            </p>

                            <p style="font-size: 14px; line-height: 1.6;">
                                If the button does not work, copy and paste this link
                                into your browser:
                            </p>

                            <p style="font-size: 13px; word-break: break-all;">
                                <a href="{{ $resetUrl }}" style="color: #2563eb;">
                                    {{ $resetUrl }}
                                </a>
                            </p>

                            <p style="font-size: 14px; line-height: 1.6;">
                                If you did not request a password reset, you can safely
                                ignore this email. Your current password will remain unchanged.
                            </p>

                        </td>
                    </tr>

                    <!-- Footer -->
                    <tr>
                        <td style="background-color: #f9fafb; padding: 20px;
                                   text-align: center; color: #6b7280; font-size: 12px;">
                            &copy; {{ date('Y') }} KUI Club. All rights reserved.
                        </td>
                    </tr>

                </table>

            </td>
        </tr>
    </table>

</body>
</html>
