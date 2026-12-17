import { Module } from '@nestjs/common';
import { LoginService } from './login.service';
import { LoginController } from './login.controller';
import { PasswordHasher } from './password-hasher';
import { PrismaModule } from '../../prisma/prisma.module';
import { PrismaUserRepository } from './repositories/prisma-user.repository';
import { USER_REPOSITORY } from './repositories/user.repository';

@Module({
  imports: [PrismaModule],
  controllers: [LoginController],
  providers: [
    LoginService,
    PasswordHasher,
    PrismaUserRepository,
    {
      provide: USER_REPOSITORY,
      useExisting: PrismaUserRepository,
    },
  ],
})
export class LoginModule {}
