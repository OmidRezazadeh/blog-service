import {
  type CallHandler,
  type ExecutionContext,
  HttpException,
  Injectable,
  type NestInterceptor,
} from '@nestjs/common';
import type { RmqContext } from '@nestjs/microservices';
import { type Observable, tap } from 'rxjs';

interface AcknowledgmentChannel {
  ack(message: object): void;
  nack(message: object, allUpTo: boolean, requeue: boolean): void;
}

@Injectable()
export class RmqAcknowledgmentInterceptor implements NestInterceptor<unknown, unknown> {
  intercept(context: ExecutionContext, next: CallHandler<unknown>): Observable<unknown> {
    const rmqContext = context.switchToRpc().getContext<RmqContext>();
    const channel: AcknowledgmentChannel = rmqContext.getChannelRef();
    const message: object = rmqContext.getMessage();

    return next.handle().pipe(
      tap({
        complete: () => channel.ack(message),
        error: (error: unknown) => {
          if (error instanceof HttpException && error.getStatus() < 500) {
            channel.ack(message);
            return;
          }

          channel.nack(message, false, false);
        },
      }),
    );
  }
}
