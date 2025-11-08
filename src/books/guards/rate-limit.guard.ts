import {
  CanActivate,
  ExecutionContext,
  HttpException,
  HttpStatus,
  Injectable,
} from '@nestjs/common';

@Injectable()
export class RateLimitGuard implements CanActivate {
  private range = 10000;
  private numOfItems = 2;

  private requestMap: Map<string, number[]> = new Map();

  canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest();
    const ip = request.ip;

    let ipArr = this.requestMap.get(ip);

    if (!ipArr) {
      this.requestMap.set(ip, [new Date().getTime()]);
      return true;
    }

    const current = new Date().getTime();
    ipArr = ipArr.filter((item) => {
      return current - item < this.range;
    });

    if (ipArr.length < this.numOfItems) {
      ipArr.push(current);
      this.requestMap.set(ip, ipArr);
      return true;
    }

    // Add current timestamp even when blocking!
    ipArr.push(current);
    this.requestMap.set(ip, ipArr);

    throw new HttpException(
      'Too many requests. Try again later.',
      HttpStatus.TOO_MANY_REQUESTS,
    );
  }
}
