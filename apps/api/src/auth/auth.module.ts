import { Global, Module } from '@nestjs/common';
import { CryptoService } from '../crypto/crypto.service';
import { AuthController } from './auth.controller';
import {
  CsrfGuard,
  MfaRequiredGuard,
  RolesGuard,
  SessionAuthGuard,
  VerifiedEmployerGuard,
} from './auth.guards';
import { AuthService } from './auth.service';

@Global()
@Module({
  controllers: [AuthController],
  providers: [
    CryptoService,
    AuthService,
    SessionAuthGuard,
    RolesGuard,
    VerifiedEmployerGuard,
    MfaRequiredGuard,
    CsrfGuard,
  ],
  exports: [
    CryptoService,
    AuthService,
    SessionAuthGuard,
    RolesGuard,
    VerifiedEmployerGuard,
    MfaRequiredGuard,
    CsrfGuard,
  ],
})
export class AuthModule {}
