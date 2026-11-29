
import {
    Body,
    Controller,
    Delete,
    Get,
    Param,
    ParseIntPipe,
    Post,
    Req,
    UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';

import { UserService } from './user.service';
import { CreateUserDto } from './dto/create-user.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';

type AuthenticatedRequest = Request & {
    user: {
        id: number;
    };
};

@Controller('users')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
export class UserController {
    constructor(
        private readonly userService: UserService,
    ) {}

    @Post()
    createUser(@Body() dto: CreateUserDto) {
        return this.userService.createUser(
            dto.name,
            dto.email,
            dto.password,
            dto.role,
        );
    }

    @Get()
    findAllUsers() {
        return this.userService.findAllUsers();
    }

    @Delete(':id')
    deleteUser(
        @Param('id', ParseIntPipe) id: number,
        @Req() req: AuthenticatedRequest,
    ) {
        return this.userService.deleteUser(id, req.user.id);
    }
}
