import { Catch, RpcExceptionFilter as NestRpcExceptionFilter, Logger } from '@nestjs/common';
import { RpcException } from '@nestjs/microservices';
import { Observable, throwError } from 'rxjs';

@Catch(RpcException)
export class RpcExceptionFilter implements NestRpcExceptionFilter<RpcException> {
  private readonly logger = new Logger('RpcExceptionFilter');

  catch(exception: RpcException): Observable<never> {
    const error = exception.getError();
    this.logger.error(`RPC Exception: ${JSON.stringify(error)}`);
    return throwError(() => error);
  }
}
