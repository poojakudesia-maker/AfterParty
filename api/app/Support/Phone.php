<?php

namespace App\Support;

/** Phone numbers are compared as digits, Indian numbers without the +91 / 0 prefix: "+91 98765 43210" → "9876543210". */
class Phone
{
    public static function norm(?string $raw): string
    {
        $d = preg_replace('/\D+/', '', (string) $raw);
        if (strlen($d) === 12 && str_starts_with($d, '91')) return substr($d, 2);
        if (strlen($d) === 11 && str_starts_with($d, '0')) return substr($d, 1);
        return $d;
    }
}
