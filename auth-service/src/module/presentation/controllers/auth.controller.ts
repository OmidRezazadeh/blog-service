import { Controller, UseInterceptors } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { AuthService } from '../../application/service/auth.service.js';
import { USER_SERVICE_PATTERNS } from '../../infrastructure/messaging/user-service.constants.js';
import { CreateUserDto } from '../../models/create-user.dto.js';
import { RmqAcknowledgmentInterceptor } from '../interceptors/rmq-acknowledgment.interceptor.js';

/**
 * RabbitMQ message handlers for authentication and user lookups.
 */
@Controller('auth')
@UseInterceptors(RmqAcknowledgmentInterceptor)
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  /**
   * Returns every stored user without the password hash.
   */
  @MessagePattern(USER_SERVICE_PATTERNS.findAll)
  findAll(): Promise<
    ReadonlyArray<{ readonly id: number; readonly name: string; readonly email: string }>
  > {
    return this.authService.findAll();
  }

  /**
   * Creates a user account and returns a bearer access token.
   */
  @MessagePattern(USER_SERVICE_PATTERNS.register)
  create(
    @Payload() createUserDto: CreateUserDto,
  ): Promise<{ readonly accessToken: string; readonly tokenType: 'Bearer' }> {
    return this.authService.create(createUserDto);
  }
}
