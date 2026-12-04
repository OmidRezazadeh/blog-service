import {
  GatewayTimeoutException,
  Inject,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ClientProxy } from '@nestjs/microservices/client/index.js';
import { firstValueFrom, timeout, TimeoutError } from 'rxjs';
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
    @Inject('USER_SERVICE')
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
    let registeredUser: RegisteredUser;

    try {
      registeredUser = await firstValueFrom(
        this.client
          .send<RegisteredUser, RegisterDto>('auth.register', registerDto)
          .pipe(timeout(5000)),
      );
    } catch (error: unknown) {
      if (error instanceof TimeoutError) {
        throw new GatewayTimeoutException('User service response timeout');
      }

      throw new ServiceUnavailableException(
        'Unable to communicate with user service',
      );
    }

    const accessToken = await this.generateAccessToken(registeredUser);

    return { accessToken };
  }

  private async createTokenResponse(user: RegisteredUser): Promise<{
    accessToken: string;
  }> {
    return {
      accessToken: await this.generateAccessToken(user),
    };
  }

  findAll() {
    return this.client.send('users.findAll', {});
  }
  async login(user: RegisteredUser) {
    return this.createTokenResponse(user);
  }
}
