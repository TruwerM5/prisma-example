import { Injectable, NestMiddleware } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { Response, NextFunction } from "express";
import type { OptionalAuthenticatedRequest } from "types";
import { UserAndJwtExpirationResponse } from "@shop/contracts";
@Injectable()
export class AuthMiddleware implements NestMiddleware {
  constructor(private jwtService: JwtService) {}

  async use(request: OptionalAuthenticatedRequest, response: Response, next: NextFunction) {
    const jwt: string | undefined = request.cookies?.jwt;
    if (!jwt) {
      next();
      return;
    }
    try {
      const payload: UserAndJwtExpirationResponse = await this.jwtService.verifyAsync(jwt);
      request.user = payload;
    } catch {
      request.user = undefined;
      response.clearCookie("jwt", {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
      });
    }

    next();
  }
}
