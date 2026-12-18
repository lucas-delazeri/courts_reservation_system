import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { LoginService } from './login.service';
import { CreateLoginDto } from './dto/create-login.dto';
import { SignInDto } from './dto/sign-in.dto';
import { UpdateLocationDto } from './dto/update-location.dto';
import { UpdateLoginDto } from './dto/update-login.dto';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import type { AuthenticatedRequest } from './guards/jwt-auth.guard';

@Controller('login')
export class LoginController {
  constructor(private readonly loginService: LoginService) {}

  @Post('sign-up')
  @HttpCode(201)
  async create(@Body() createLoginDto: CreateLoginDto) {
    return this.loginService.register(createLoginDto);
  }

  @Post('sign-in')
  @HttpCode(200)
  async signIn(@Body() signInDto: SignInDto) {
    return this.loginService.signIn(signInDto);
  }

  @Patch('location')
  @UseGuards(JwtAuthGuard)
  @HttpCode(200)
  async updateLocation(
    @Req() request: AuthenticatedRequest,
    @Body() updateLocationDto: UpdateLocationDto,
  ) {
    return this.loginService.updateLocation(
      request.user!.sub,
      updateLocationDto,
    );
  }

  @Get()
  @HttpCode(200)
  findAll() {
    return this.loginService.findAll();
  }

  @Get(':id')
  @HttpCode(200)
  findOne(@Param('id') id: string) {
    return this.loginService.findOne(+id);
  }

  @Patch(':id')
  @HttpCode(200)
  update(@Param('id') id: string, @Body() updateLoginDto: UpdateLoginDto) {
    return this.loginService.update(+id, updateLoginDto);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@Param('id') id: string) {
    return this.loginService.remove(+id);
  }
}
