
import { HttpException, Injectable } from '@nestjs/common';

export interface AcknowledgmentChannel {
  ack(message: object): void;
  nack(message: object, allUpTo: boolean, requeue: boolean): void;
}

@Injectable()
export class RmqAcknowledgmentService {
  async run<T>(
    channel: AcknowledgmentChannel,
    message: object,
    handler: () => Promise<T>,
  ): Promise<T> {
    try {
      const result = await handler();

      channel.ack(message);

      return result;
    } catch (error: unknown) {
      this.handleFailure(channel, message, error);
      throw error;
    }
  }

  private handleFailure(
    channel: AcknowledgmentChannel,
    message: object,
    error: unknown,
  ): void {
    const isClientError =
      error instanceof HttpException && error.getStatus() < 500;

    if (isClientError) {
      channel.ack(message);
      return;
    }

    channel.nack(message, false, false);
  }
}
