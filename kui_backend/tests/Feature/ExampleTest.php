<?php

test('the backend health endpoint responds successfully', function () {
    $this->get('/up')->assertOk();
});
