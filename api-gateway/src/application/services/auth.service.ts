import {
  ConflictException,
  GatewayTimeoutException,
  HttpStatus,
  Inject,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ClientProxy } from '@nestjs/microservices/client/index.js';
import { firstValueFrom, timeout, TimeoutError } from 'rxjs';
import { REGISTER_TIMEOUT_MS } from '../../config/user-service.config.js';
import {
  USER_SERVICE,
  USER_SERVICE_PATTERNS,
} from '../../infrastructure/messaging/user-service.constants.js';
import { RegisterDto } from '../../presentation/dto/register.dto.js';

export interface RegisteredUser {
  id: number;
  email: string;
  name: string;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly jwtService: JwtService,
    @Inject(USER_SERVICE)
    private readonly client: ClientProxy,
  ) {}

  async generateAccessToken(user: RegisteredUser): Promise<string> {
    return this.jwtService.signAsync({
      sub: user.id,
      email: user.email,
      name: user.name,
    });
  }

  async register(registerDto: RegisterDto): Promise<{ accessToken: string }> {
    let response: { accessToken: string };

    try {
      response = await firstValueFrom(
        this.client
          .send<{ accessToken: string }, RegisterDto>(
            USER_SERVICE_PATTERNS.register,
            registerDto,
          )
          .pipe(timeout({ first: REGISTER_TIMEOUT_MS })),
      );
    } catch (error: unknown) {
      if (error instanceof TimeoutError) {
        throw new GatewayTimeoutException('User service response timeout');
      }

      if (
        typeof error === 'object' &&
        error !== null &&
        'statusCode' in error &&
        error.statusCode === HttpStatus.CONFLICT
      ) {
        throw new ConflictException('Email is already registered');
      }

      throw new ServiceUnavailableException(
        'Unable to communicate with user service',
      );
    }

    return { accessToken: response.accessToken };
  }

  private async createTokenResponse(user: RegisteredUser): Promise<{
    accessToken: string;
  }> {
    return {
      accessToken: await this.generateAccessToken(user),
    };
  }

  findAll() {
    return this.client.send(USER_SERVICE_PATTERNS.findAll, {});
  }
  async login(user: RegisteredUser) {
    return this.createTokenResponse(user);
  }
}
