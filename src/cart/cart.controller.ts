import {
  Controller,
  Post,
  Get,
  Req,
  Res,
  Body,
  ParseIntPipe,
  Patch,
  Param,
  BadRequestException,
  Delete,
} from "@nestjs/common";
import { CartService } from "./cart.service";
import type { Response } from "express";
import type { OptionalAuthenticatedRequest } from "types";
import type { GetCartResponse, DeleteCartItemResponse, DeleteAllCartItemsResponse } from "@shop/contracts";
import { UpdateCartItemDto } from "./dto/update-cart.dto";
@Controller("cart")
export class CartController {
  constructor(private readonly cartService: CartService) {}

  @Get()
  async getCart(@Req() request: OptionalAuthenticatedRequest): Promise<GetCartResponse> {
    const userId = request.user?.userId;
    const cartToken: string | undefined = request.cookies?.cartToken;
    return this.cartService.getCart(cartToken, userId);
  }

  @Post("add-to-cart")
  async addToCart(
    @Req() request: OptionalAuthenticatedRequest,
    @Res({ passthrough: true }) response: Response,
    @Body("productId", ParseIntPipe) productId: number,
  ): Promise<GetCartResponse> {
    let cartToken: string | undefined = request.cookies?.cartToken;
    const userId = request.user?.userId;
    const result = await this.cartService.addToCart(productId, cartToken, userId);
    if (!cartToken) {
      cartToken = result.cartToken;
      response.cookie("cartToken", cartToken, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        maxAge: 30 * 24 * 60 * 60 * 1000,
      });
    }
    const cart = await this.cartService.getCart(cartToken, userId);
    return cart;
  }

  @Patch("set-quantity/:id")
  async setProductQuantity(
    @Param("id", ParseIntPipe) productId: number,
    @Req() request: OptionalAuthenticatedRequest,
    @Body() body: UpdateCartItemDto,
  ): Promise<GetCartResponse | undefined> {
    const cartToken = request.cookies.cartToken;
    const userId = request.user?.userId;
    const result = await this.cartService.setProductQuantity(productId, body.quantity, cartToken, userId);
    if (!result) {
      throw new BadRequestException();
    }
    return result;
  }

  @Delete("remove-item/:id")
  async removeItemFromCart(
    @Param("id", ParseIntPipe) cartItemId: number,
    @Req() request: OptionalAuthenticatedRequest,
  ): Promise<DeleteCartItemResponse> {
    const cartToken = request.cookies.cartToken;
    if (!cartToken) {
      throw new BadRequestException();
    }
    return this.cartService.removeItemFromCart(cartItemId, cartToken);
  }

  @Delete("clear")
  async clearCart(@Req() request: OptionalAuthenticatedRequest): Promise<DeleteAllCartItemsResponse> {
    const cartToken = request.cookies.cartToken;
    return this.cartService.deleteAllCartItems(cartToken);
  }
}
