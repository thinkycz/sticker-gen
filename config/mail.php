<?php

declare(strict_types=1);

// Capture incidental framework messages in memory. No outbound transport.
return [
    'default' => 'array',
    'mailers' => ['array' => ['transport' => 'array']],
];
