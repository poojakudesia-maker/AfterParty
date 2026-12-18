<?php

namespace App\Http\Controllers\Api;

use App\Models\User;
use App\Support\Present;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Password;
use Illuminate\Validation\Rules\Password as PasswordRule;
use Illuminate\Validation\ValidationException;

class AuthController extends ApiController
{
    public function register(Request $r)
    {
        $data = $r->validate([
            'name' => ['required', 'string', 'min:2', 'max:60'],
            'email' => ['required', 'email', 'max:120', 'unique:users,email'],
            'password' => ['required', PasswordRule::min(8)],
        ], ['email.unique' => 'An account with this email already exists. Log in instead.']);
        $user = User::create(['name' => trim($data['name']), 'email' => strtolower($data['email']), 'password' => $data['password']]);
        return response()->json(['token' => $this->token($user, $r), 'user' => Present::user($user, true)], 201);
    }

    /** A guest who RSVP'd with name + phone adds an email and password. Same user, so their RSVPs and albums stay. */
    public function upgrade(Request $r)
    {
        $u = $r->user();
        abort_unless($u->is_guest, 409, 'You already have an account.');
        $data = $r->validate([
            'name' => ['required', 'string', 'min:2', 'max:60'],
            'email' => ['required', 'email', 'max:120', 'unique:users,email'],
            'password' => ['required', PasswordRule::min(8)],
        ], ['email.unique' => 'An account with this email already exists. Log in instead.']);
        $u->forceFill(['name' => trim($data['name']), 'email' => strtolower($data['email']), 'password' => $data['password'], 'is_guest' => false])->save();
        return ['user' => Present::user($u, true)];
    }

    /** Five wrong passwords lock the account for 30 seconds, like the prototype's OTP lockout. */
    public function login(Request $r)
    {
        $data = $r->validate(['email' => ['required', 'email'], 'password' => ['required', 'string']]);
        $user = User::where('email', strtolower($data['email']))->first();
        if ($user && $user->locked_until && $user->locked_until->isFuture()) {
            throw ValidationException::withMessages(['password' => 'Too many tries. Try again in '.max(1, (int) ceil(now()->diffInSeconds($user->locked_until, true))).' seconds.'])->status(429);
        }
        if (! $user || ! Hash::check($data['password'], $user->password)) {
            if ($user) {
                $user->failed_logins++;
                if ($user->failed_logins >= 5) { $user->locked_until = now()->addSeconds(30); $user->failed_logins = 0; }
                $user->save();
                $left = 5 - $user->failed_logins;
                $msg = $user->locked_until?->isFuture() ? 'Too many tries. Try again in 30 seconds.' : 'Wrong email or password. '.$left.' '.($left === 1 ? 'try' : 'tries').' left.';
                throw ValidationException::withMessages(['password' => $msg]);
            }
            throw ValidationException::withMessages(['password' => 'Wrong email or password.']);
        }
        $user->forceFill(['failed_logins' => 0, 'locked_until' => null])->save();
        return ['token' => $this->token($user, $r), 'user' => Present::user($user, true)];
    }

    public function logout(Request $r)
    {
        $r->user()->currentAccessToken()?->delete();
        if ($t = $r->input('push_token')) $r->user()->pushTokens()->where('token', $t)->delete();
        return response()->noContent();
    }

    public function forgot(Request $r)
    {
        $r->validate(['email' => ['required', 'email']]);
        Password::sendResetLink(['email' => strtolower($r->email)]);
        // Same answer whether or not the account exists.
        return ['message' => 'If that email has an account, a reset code is on its way.'];
    }

    public function reset(Request $r)
    {
        $r->validate(['email' => ['required', 'email'], 'token' => ['required'], 'password' => ['required', PasswordRule::min(8)]]);
        $status = Password::reset(
            ['email' => strtolower($r->email), 'token' => $r->token, 'password' => $r->password],
            function (User $u, string $pw) { $u->forceFill(['password' => $pw])->save(); $u->tokens()->delete(); }
        );
        if ($status !== Password::PASSWORD_RESET) throw ValidationException::withMessages(['token' => 'That reset link has expired. Ask for a new one.']);
        return ['message' => 'Password changed. Log in with your new password.'];
    }

    private function token(User $u, Request $r): string
    {
        return $u->createToken(substr($r->input('device', 'app'), 0, 60))->plainTextToken;
    }
}
