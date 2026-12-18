import { Module } from '@nestjs/common';
import { JwtModule, JwtModuleOptions, JwtService } from '@nestjs/jwt';
import { LoginService } from './login.service';
import { LoginController } from './login.controller';
import { PasswordHasher } from './password-hasher';
import { PrismaModule } from '../../prisma/prisma.module';
import { PrismaUserRepository } from './repositories/prisma-user.repository';
import { USER_REPOSITORY } from './repositories/user.repository';
import { JWT_SIGNER } from './jwt-signer';
import { JwtAuthGuard } from './guards/jwt-auth.guard';

@Module({
  imports: [
    PrismaModule,
    JwtModule.registerAsync({
      useFactory: (): JwtModuleOptions => {
        const secret = process.env.JWT_SECRET;
        if (!secret) {
          throw new Error('JWT_SECRET must be set to issue access tokens.');
        }

        return {
          secret,
          signOptions: { expiresIn: '4h' },
        };
      },
    }),
  ],
  controllers: [LoginController],
  providers: [
    LoginService,
    PasswordHasher,
    JwtAuthGuard,
    PrismaUserRepository,
    {
      provide: JWT_SIGNER,
      useExisting: JwtService,
    },
    {
      provide: USER_REPOSITORY,
      useExisting: PrismaUserRepository,
    },
  ],
  exports: [JwtAuthGuard, JWT_SIGNER],
})
export class LoginModule {}
