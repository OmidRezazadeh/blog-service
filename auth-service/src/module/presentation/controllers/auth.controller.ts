import { Controller, UseInterceptors } from '@nestjs/common';
import { Ctx, MessagePattern, Payload, RmqContext } from '@nestjs/microservices';
import { AuthService } from '../../application/service/auth.service.js';
import { RmqAcknowledgmentService } from '../../infrastructure/messaging/rmq-acknowledgment.service.js';
import { USER_SERVICE_PATTERNS } from '../../infrastructure/messaging/user-service.constants.js';
import { CreateUserDto } from '../../models/create-user.dto.js';

/**
 * RabbitMQ message handlers for authentication and user lookups.
 */
@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly rmqAcknowledgment: RmqAcknowledgmentService,
  ) {}

  @MessagePattern(USER_SERVICE_PATTERNS.findAll)

  findAll(): Promise<
    ReadonlyArray<{
      readonly id: number;
      readonly name: string;
      readonly email: string;
    }>
  > {
    return this.authService.findAll();
  }

  @MessagePattern(USER_SERVICE_PATTERNS.register)
  create(
    @Payload() createUserDto: CreateUserDto,
    @Ctx() context: RmqContext,
  ): Promise<{ readonly accessToken: string; readonly tokenType: 'Bearer' }> {
     return this.rmqAcknowledgment.run(
      context.getChannelRef(),
      context.getMessage(),
      () => this.authService.create(createUserDto),
    );
  }
}
