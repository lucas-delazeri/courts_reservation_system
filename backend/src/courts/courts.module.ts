import { Module } from '@nestjs/common';
import { LoginModule } from '../auth/login/login.module';
import { PrismaModule } from '../prisma/prisma.module';
import { CourtsController } from './courts.controller';
import { CourtsService } from './courts.service';

@Module({
  imports: [LoginModule, PrismaModule],
  controllers: [CourtsController],
  providers: [CourtsService],
})
export class CourtsModule {}
