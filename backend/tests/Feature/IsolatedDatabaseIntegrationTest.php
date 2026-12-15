<?php

use Illuminate\Routing\Middleware\ThrottleRequests;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;

beforeEach(function (): void {
    if (getenv('KUI_ISOLATED_INTEGRATION_TESTS') !== '1') {
        $this->markTestSkipped('Run via scripts/test-isolated-mariadb.sh on a disposable server.');
    }
    $socket = config('database.connections.mysql.unix_socket');
    if (config('database.default') !== 'mysql' || config('database.connections.mysql.database') !== 'kui_club' || ! is_string($socket) || ! preg_match('#^/tmp/kui-isolated-db\.[A-Za-z0-9]+/db\.sock$#', $socket)) {
        throw new RuntimeException('Refusing to run integration fixtures outside the isolated database.');
    }
    $this->withoutMiddleware(ThrottleRequests::class);
});

it('registers separate departments, verifies email, signs in and resets the password', function (): void {
    DB::table('departments')->insert([
        ['department_code' => 'COM', 'department_name' => 'Test COM department', 'is_active' => 1],
        ['department_code' => 'BIT', 'department_name' => 'Test BIT department', 'is_active' => 1],
        ['department_code' => 'OTHERS', 'department_name' => 'Test Others category', 'is_active' => 1],
    ]);
    DB::table('email_domain_policies')->insert(['email_domain' => 'student.kibu.ac.ke', 'is_allowed' => 1, 'requires_registration_no' => 1, 'requires_manual_approval' => 0]);
    $com = DB::table('departments')->where('department_code', 'COM')->value('department_id');
    $bit = DB::table('departments')->where('department_code', 'BIT')->value('department_id');
    $this->getJson('/api/v1/departments')->assertOk()->assertJsonCount(3, 'data');
    $payload = ['registration_no' => 'com/1234/25', 'email' => 'com123425@student.kibu.ac.ke', 'password' => 'test-password-123', 'password_confirmation' => 'test-password-123', 'first_name' => 'Test', 'last_name' => 'Student', 'department_id' => $com];
    $this->postJson('/api/v1/auth/register', array_merge($payload, ['email' => 'bit123425@student.kibu.ac.ke']))->assertUnprocessable()->assertJsonValidationErrors('email');
    $this->postJson('/api/v1/auth/register', array_merge($payload, ['registration_no' => 'com-1234-25']))->assertUnprocessable()->assertJsonValidationErrors('registration_no');
    $this->postJson('/api/v1/auth/register', array_merge($payload, ['email' => 'com123426@student.kibu.ac.ke']))->assertUnprocessable()->assertJsonValidationErrors('email');
    $this->postJson('/api/v1/auth/register', array_merge($payload, ['email' => 'com123425@other.example']))->assertUnprocessable()->assertJsonValidationErrors('email');
    $this->postJson('/api/v1/auth/register', array_merge($payload, ['registration_no' => '123/1234/25']))->assertUnprocessable()->assertJsonValidationErrors('registration_no');
    $response = $this->postJson('/api/v1/auth/register', array_merge($payload, ['department_id' => $bit]))->assertCreated()->assertJsonPath('data.account_status', 'pending_verification');
    $userId = $response->json('data.user_id');
    expect((int) DB::table('users')->where('user_id', $userId)->value('department_id'))->toBe((int) $com);
    $message = Mail::mailer('array')->getSymfonyTransport()->messages()->last()->getOriginalMessage()->getTextBody();
    expect(preg_match('/\b[a-f0-9]{64}\b/', $message, $matches))->toBe(1);
    $verificationToken = $matches[0];
    expect($response->getContent())->not->toContain($verificationToken);
    expect(DB::table('auth_tokens')->where('user_id', $userId)->where('token_purpose', 'email_verification')->value('token_hash'))->toBe(hash('sha256', $verificationToken));
    $this->postJson('/api/v1/auth/login', ['email' => $payload['email'], 'password' => $payload['password']])->assertForbidden();
    $unknown = $this->postJson('/api/v1/auth/resend-verification', ['email' => 'unknown@student.kibu.ac.ke'])->assertOk();
    $resend = $this->postJson('/api/v1/auth/resend-verification', ['email' => $payload['email']])->assertOk();
    expect($resend->json('message'))->toBe($unknown->json('message'));
    $this->postJson('/api/v1/auth/verify-email', ['token' => $verificationToken])->assertUnprocessable();
    $message = Mail::mailer('array')->getSymfonyTransport()->messages()->last()->getOriginalMessage()->getTextBody();
    expect(preg_match('/\b[a-f0-9]{64}\b/', $message, $matches))->toBe(1);
    $verificationToken = $matches[0];
    expect($resend->getContent())->not->toContain($verificationToken);
    $this->postJson('/api/v1/auth/verify-email', ['token' => $verificationToken])->assertOk()->assertJsonPath('data.account_status', 'active');
    $this->postJson('/api/v1/auth/verify-email', ['token' => $verificationToken])->assertUnprocessable();
    $login = $this->postJson('/api/v1/auth/login', ['email' => $payload['email'], 'password' => $payload['password']])->assertOk();
    $bearer = $login->json('data.access_token');
    $this->withToken($bearer)->getJson('/api/v1/users/profile')->assertOk()->assertJsonPath('data.user.user_id', $userId);
    $this->withToken($bearer)->getJson('/api/v1/rbac/my-access')->assertOk();
    $this->withToken($bearer)->patchJson('/api/v1/users/profile', ['first_name' => '', 'bio' => 'Should not persist'])->assertUnprocessable();
    $this->withToken($bearer)->patchJson('/api/v1/users/profile', ['first_name' => 'Updated', 'bio' => 'Test biography'])->assertOk();
    $this->withToken($bearer)->patchJson('/api/v1/users/preferences', ['email_notifications_enabled' => false, 'digest_frequency' => 'weekly'])->assertOk();
    $this->withToken($bearer)->getJson('/api/v1/users/profile')->assertOk()->assertJsonPath('data.user.first_name', 'Updated')->assertJsonPath('data.profile.bio', 'Test biography')->assertJsonPath('data.preferences.email_notifications_enabled', false)->assertJsonPath('data.preferences.digest_frequency', 'weekly');
    $forgot = $this->postJson('/api/v1/auth/forgot-password', ['email' => $payload['email']])->assertOk();
    $message = Mail::mailer('array')->getSymfonyTransport()->messages()->last()->getOriginalMessage()->getTextBody();
    expect(preg_match('/\b[a-f0-9]{64}\b/', $message, $matches))->toBe(1);
    $resetToken = $matches[0];
    expect($forgot->getContent())->not->toContain($resetToken);
    $this->postJson('/api/v1/auth/reset-password', ['token' => $resetToken, 'password' => 'new-test-password-123', 'password_confirmation' => 'new-test-password-123'])->assertOk();
    $this->postJson('/api/v1/auth/reset-password', ['token' => $resetToken, 'password' => 'new-test-password-123', 'password_confirmation' => 'new-test-password-123'])->assertUnprocessable();
    $this->app['auth']->forgetGuards();
    $this->withToken($bearer)->getJson('/api/v1/users/profile')->assertUnauthorized();
    $this->postJson('/api/v1/auth/login', ['email' => $payload['email'], 'password' => $payload['password']])->assertUnauthorized();
    $newLogin = $this->postJson('/api/v1/auth/login', ['email' => $payload['email'], 'password' => 'new-test-password-123'])->assertOk();
    $newBearer = $newLogin->json('data.access_token');
    $this->app['auth']->forgetGuards();
    $this->withToken($newBearer)->patchJson('/api/v1/auth/password', ['current_password' => 'wrong-password', 'password' => 'final-test-password-123', 'password_confirmation' => 'final-test-password-123'])->assertUnprocessable();
    $this->withToken($newBearer)->patchJson('/api/v1/auth/password', ['current_password' => 'new-test-password-123', 'password' => 'final-test-password-123', 'password_confirmation' => 'final-test-password-123'])->assertOk();
    $this->app['auth']->forgetGuards();
    $this->withToken($newBearer)->getJson('/api/v1/users/profile')->assertUnauthorized();
    $finalLogin = $this->postJson('/api/v1/auth/login', ['email' => $payload['email'], 'password' => 'final-test-password-123'])->assertOk();
    $finalBearer = $finalLogin->json('data.access_token');
    $this->app['auth']->forgetGuards();
    $this->withToken($finalBearer)->postJson('/api/v1/auth/logout')->assertOk();
    $this->app['auth']->forgetGuards();
    $this->withToken($finalBearer)->getJson('/api/v1/users/profile')->assertUnauthorized();
    $others = DB::table('departments')->where('department_code', 'OTHERS')->value('department_id');
    foreach ([['BIT/4567/25', 'bit456725@student.kibu.ac.ke', $bit], ['xyz/2345/25', 'xyz234525@student.kibu.ac.ke', $others], ['com1/1234/25', 'com1123425@student.kibu.ac.ke', $others]] as [$registration, $email, $expectedDepartment]) {
        $otherPayload = array_merge($payload, ['registration_no' => $registration, 'email' => $email, 'department_id' => $com]);
        $registered = $this->postJson('/api/v1/auth/register', $otherPayload)->assertCreated();
        expect((int) DB::table('users')->where('user_id', $registered->json('data.user_id'))->value('department_id'))->toBe((int) $expectedDepartment);
    }
    DB::table('departments')->where('department_code', 'OTHERS')->update(['is_active' => false]);
    $this->postJson('/api/v1/auth/register', array_merge($payload, ['registration_no' => 'eng/1234/25', 'email' => 'eng123425@student.kibu.ac.ke']))->assertUnprocessable()->assertJsonValidationErrors('department_id');
    DB::table('departments')->where('department_code', 'BIT')->update(['department_code' => 'TEST_MISSING']);
    $this->postJson('/api/v1/auth/register', array_merge($payload, ['registration_no' => 'bit/7890/25', 'email' => 'bit789025@student.kibu.ac.ke']))->assertUnprocessable()->assertJsonValidationErrors('department_id');
});

it('enforces roles and persists group requests, notifications and project deletion on the database schema', function (): void {
    $departmentId = DB::table('departments')->where('department_code', 'CIS')->value('department_id');
    $adminId = DB::table('users')->insertGetId(['email' => 'admin@example.invalid', 'password_hash' => bcrypt('test-password'), 'first_name' => 'Test', 'last_name' => 'Admin', 'department_id' => $departmentId, 'account_status' => 'active', 'email_verified_at' => now()], 'user_id');
    $studentId = DB::table('users')->insertGetId(['email' => 'student@example.invalid', 'password_hash' => bcrypt('test-password'), 'first_name' => 'Test', 'last_name' => 'Member', 'department_id' => $departmentId, 'account_status' => 'active', 'email_verified_at' => now()], 'user_id');
    foreach ([$adminId => 'admin', $studentId => 'student'] as $id => $role) {
        DB::table('user_roles')->insert(['user_id' => $id, 'role_id' => DB::table('roles')->where('role_key', $role)->value('role_id')]);
    }
    $admin = \App\Models\User::findOrFail($adminId)->createToken('integration-test')->plainTextToken;
    $student = \App\Models\User::findOrFail($studentId)->createToken('integration-test')->plainTextToken;
    $this->withToken($student)->postJson('/api/v1/groups', [])->assertForbidden();
    $this->withToken($student)->getJson('/api/v1/users')->assertForbidden();
    $this->app['auth']->forgetGuards();
    $event = $this->withToken($admin)->postJson('/api/v1/events', ['title' => 'Test event', 'event_type' => 'workshop', 'starts_at' => now()->addDays(3)->toDateTimeString(), 'ends_at' => now()->addDays(3)->addHours(1)->toDateTimeString(), 'visibility' => 'public', 'registration_enabled' => true])->assertCreated();
    $eventId = $event->json('data.event_id');
    expect(DB::selectOne('SELECT @kui_actor_user_id AS actor')->actor)->toBeNull();
    $this->withToken($admin)->putJson("/api/v1/events/$eventId", ['title' => 'Updated test event'])->assertOk();
    expect(DB::selectOne('SELECT @kui_actor_user_id AS actor')->actor)->toBeNull();
    $this->withToken($admin)->patchJson("/api/v1/events/$eventId/publish")->assertOk();
    $idea = $this->withToken($admin)->postJson('/api/v1/ideas', ['idea_title' => 'Test idea', 'problem_statement' => 'Test problem', 'proposed_solution' => 'Test solution'])->assertCreated();
    $ideaId = $idea->json('data.content_id');
    $this->withToken($admin)->postJson("/api/v1/ideas/$ideaId/publish")->assertOk();
    $group = $this->withToken($admin)->postJson('/api/v1/groups', ['group_name' => 'Test Group', 'slug' => 'test-group', 'objective' => 'Synthetic test', 'team_size_limit' => 5, 'visibility' => 'public'])->assertCreated();
    $groupId = $group->json('data.group_id');
    $this->app['auth']->forgetGuards();
    $this->withToken($student)->postJson("/api/v1/events/$eventId/register")->assertCreated()->assertJsonPath('data.registration_status', 'registered');
    $this->withToken($student)->postJson("/api/v1/ideas/$ideaId/request-collaboration", ['request_message' => 'Test collaboration'])->assertCreated()->assertJsonPath('data.request_status', 'pending');
    $join = $this->withToken($student)->postJson("/api/v1/groups/$groupId/join-requests", ['message' => 'Test request'])->assertCreated()->assertJsonPath('data.status', 'pending');
    expect(DB::table('group_join_requests')->where('group_join_request_id', $join->json('data.group_join_request_id'))->value('request_message'))->toBe('Test request');
    $this->app['auth']->forgetGuards();
    $inbox = $this->withToken($admin)->getJson('/api/v1/notifications')->assertOk();
    $notificationId = $inbox->json('data.data.0.notification_id');
    expect($notificationId)->not->toBeNull();
    $groupThread = $this->withToken($admin)->postJson('/api/v1/discussions/threads', ['thread_type' => 'group', 'group_id' => $groupId, 'thread_title' => 'Private group discussion'])->assertCreated();
    $groupThreadId = $groupThread->json('data.thread_id');
    $this->withToken($admin)->getJson("/api/v1/discussions/threads/$groupThreadId/posts")->assertOk();
    $this->withToken($admin)->patchJson("/api/v1/notifications/$notificationId/read")->assertOk();
    expect(DB::table('notifications')->where('notification_id', $notificationId)->value('read_at'))->not->toBeNull();
    $this->app['auth']->forgetGuards();
    $this->withToken($student)->patchJson("/api/v1/notifications/$notificationId/read")->assertNotFound();
    $this->withToken($student)->getJson("/api/v1/discussions/threads/$groupThreadId/posts")->assertForbidden();
    $this->withToken($student)->postJson("/api/v1/discussions/threads/$groupThreadId/posts", ['post_body' => 'Denied'])->assertForbidden();
    $thread = $this->withToken($student)->postJson('/api/v1/discussions/threads', ['thread_type' => 'forum', 'thread_title' => 'Test discussion', 'thread_description' => 'Synthetic forum post'])->assertCreated();
    $threadId = $thread->json('data.thread_id');
    $this->withToken($student)->getJson('/api/v1/discussions/forum')->assertOk()->assertJsonFragment(['thread_title' => 'Test discussion']);
    $this->withToken($student)->postJson("/api/v1/discussions/threads/$threadId/posts", ['post_body' => 'Test reply'])->assertCreated();
    $this->withToken($student)->getJson("/api/v1/discussions/threads/$threadId/posts")->assertOk()->assertJsonFragment(['post_body' => 'Test reply']);
    DB::statement('SET @kui_content_state_change = 1');
    DB::table('content_items')->where('content_id', $threadId)->update(['lifecycle_status' => 'restricted']);
    DB::statement('SET @kui_content_state_change = NULL');
    $this->withToken($student)->getJson("/api/v1/discussions/threads/$threadId/posts")->assertNotFound();
    $this->withToken($student)->postJson("/api/v1/discussions/threads/$threadId/posts", ['post_body' => 'Denied'])->assertNotFound();
    $project = $this->withToken($student)->postJson('/api/v1/projects', ['project_title' => 'Test project'])->assertCreated();
    $projectId = $project->json('data.content_id');
    $this->withToken($student)->postJson("/api/v1/projects/$projectId/publish")->assertOk();
    $this->app['auth']->forgetGuards();
    $this->withToken($admin)->postJson("/api/v1/projects/$projectId/ratings", ['score' => 4, 'feedback' => 'Test rating'])->assertOk();
    $ratings = $this->getJson("/api/v1/projects/$projectId/ratings")->assertOk();
    expect($ratings->getContent())->not->toContain('admin@example.invalid')->not->toContain('password_hash')->not->toContain('registration_no');
    $this->app['auth']->forgetGuards();
    $this->withToken($student)->deleteJson("/api/v1/projects/$projectId")->assertOk();
    $this->app['auth']->forgetGuards();
    $this->withToken($admin)->postJson("/api/v1/projects/$projectId/ratings", ['score' => 3])->assertNotFound();
    expect(DB::table('content_items')->where('content_id', $projectId)->value('deleted_at'))->not->toBeNull();
    expect(DB::table('projects')->where('content_id', $projectId)->exists())->toBeTrue();
    $this->app['auth']->forgetGuards();
    $this->withToken($admin)->deleteJson("/api/v1/ideas/$ideaId")->assertOk();
    $this->app['auth']->forgetGuards();
    $this->withToken($student)->postJson("/api/v1/ideas/$ideaId/request-collaboration", ['request_message' => 'Should be rejected'])->assertNotFound();

    DB::select('CALL sp_set_user_account_status(?, ?, ?, ?)', [$studentId, $adminId, 'suspended', 'Synthetic test']);
    $this->app['auth']->forgetGuards();
    $this->withToken($student)->getJson('/api/v1/users/profile')->assertUnauthorized();

});

it('excludes the removed Q&A schema while retaining forum tables', function (): void {
    $tables = DB::table('information_schema.tables')->where('table_schema', 'kui_club')->pluck('table_name')->all();
    expect($tables)->not->toContain('questions', 'answers', 'question_categories', 'discussion_comments')
        ->toContain('discussion_threads', 'discussion_posts');
    $views = DB::table('information_schema.views')->where('table_schema', 'kui_club')->pluck('table_name')->all();
    expect($views)->not->toContain('v_published_questions', 'v_question_answer_summary');
    $procedures = DB::table('information_schema.routines')->where('routine_schema', 'kui_club')->pluck('routine_name')->all();
    expect($procedures)->not->toContain('sp_accept_question_answer');
    expect(DB::table('permissions')->where('permission_key', 'like', 'qna.%')->exists())->toBeFalse();
});
