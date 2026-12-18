import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { LoginModule } from './auth/login/login.module';
import { CourtsModule } from './courts/courts.module';

@Module({
  imports: [LoginModule, CourtsModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
