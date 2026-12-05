import NextAuth from "next-auth";
import { NextResponse } from "next/server";

import authConfig from "./auth.config";
import {
    apiAuthPrefix,
    authRoutes,
    DEFAULT_LOGIN_REDIRECT,
    protectedRoutes,
    publicRoutes,
} from "@/routes";

const { auth } = NextAuth(authConfig);

export default auth((req) => {
    const { nextUrl } = req;
    const isLoggedIn = !!req.auth;

    const matchesRoute = (route: string) =>
        nextUrl.pathname === route || nextUrl.pathname.startsWith(`${route}/`);
    const isApiAuthRoute = matchesRoute(apiAuthPrefix);
    const isPublicRoute = publicRoutes.some(matchesRoute);
    const isAuthRoute = authRoutes.some(matchesRoute);
    const isProtectedRoute = protectedRoutes.some(matchesRoute);

    if (isApiAuthRoute) {
        return NextResponse.next();
    }

    if (isLoggedIn && isAuthRoute) {
        return NextResponse.redirect(new URL(DEFAULT_LOGIN_REDIRECT, nextUrl));
    }

    if (isLoggedIn && isPublicRoute && nextUrl.pathname === "/") {
        return NextResponse.redirect(new URL(DEFAULT_LOGIN_REDIRECT, nextUrl));
    }

    if (!isLoggedIn && isProtectedRoute) {
        const redirectUrl = new URL("/auth/sign-in", nextUrl);
        redirectUrl.searchParams.set(
            "callbackUrl",
            `${nextUrl.pathname}${nextUrl.search}`,
        );
        return NextResponse.redirect(redirectUrl);
    }

    return NextResponse.next();
});

export const config = {
    matcher: ["/((?!.+\\.[\\w]+$|_next).*)", "/", "/(api|trpc)(/.*|$)"],
};
