import { NextResponse } from "next/server";
import { getServerSession, Session } from "next-auth";
import { authOptions } from "@/lib/auth";
import { Role } from "@prisma/client";
import { ApiError } from "@/types";

type HandlerFn<T> = (
  req: Request,
  context: { params: Promise<T>; session: Session }
) => Promise<NextResponse>;

/**
 * Wraps an API route handler with authentication + role-based authorization.
 * Usage: export const GET = withAuth(handler, [Role.SUPER_ADMIN, Role.ADMIN])
 */
export function withAuth<T = any>(
  handler: HandlerFn<T>,
  allowedRoles?: Role[],
  options: { skipPasswordCheck?: boolean } = {}
) {
  return async (req: Request, context: { params: Promise<T> }) => {
    try {
      const session = await getServerSession(authOptions);

      if (!session || !session.user) {
        const error: ApiError = {
          success: false,
          error: "Unauthorized. Please log in.",
          statusCode: 401,
        };
        return NextResponse.json(error, { status: 401 });
      }



      if (allowedRoles && !allowedRoles.includes(session.user.role)) {
        const error: ApiError = {
          success: false,
          error: "Forbidden. You don't have permission to perform this action.",
          statusCode: 403,
        };
        return NextResponse.json(error, { status: 403 });
      }

      return handler(req, { ...context, session });
    } catch (error) {
      console.error("[withAuth] Unexpected error:", error);
      const apiError: ApiError = {
        success: false,
        error: "Internal server error",
        statusCode: 500,
      };
      return NextResponse.json(apiError, { status: 500 });
    }
  };
}

/**
 * Sends a standardized success response
 */
export function successResponse<T>(
  data: T,
  message?: string,
  status = 200
): NextResponse {
  return NextResponse.json(
    { success: true, data, message },
    { status }
  );
}

/**
 * Sends a standardized error response
 */
export function errorResponse(
  error: string,
  statusCode: number
): NextResponse {
  const body: ApiError = { success: false, error, statusCode };
  return NextResponse.json(body, { status: statusCode });
}
