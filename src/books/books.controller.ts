import { BooksService } from './books.service';
import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { CreateBookDto } from './dto/create-book.dto';
import { ListBooksQueryDto } from './dto/list-books.query.dto';
import { UpdateBookDto } from './dto/update-book.dto';
import { ApiKeyGuard } from './guards/api-key.guard';
import { RateLimitGuard } from './guards/rate-limit.guard';

@Controller('books')
export class BooksController {
  constructor(private booksService: BooksService) {}

  @Post()
  //   @UseGuards(ApiKeyGuard)
  @UseGuards(RateLimitGuard)
  create(@Body() dto: CreateBookDto) {
    return this.booksService.create(dto);
  }

  @Get()
  list(@Query() query: ListBooksQueryDto) {
    return this.booksService.list(query);
  }

  @Get(':id')
  getOne(@Param('id', ParseIntPipe) id: number) {
    return this.booksService.getOne(id);
  }

  @Delete(':id')
  @UseGuards(ApiKeyGuard)
  deleteOne(@Param('id', ParseIntPipe) id: number) {
    return this.booksService.deleteOne(id);
  }

  @Put(':id')
  @UseGuards(ApiKeyGuard)
  updateOne(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateBookDto) {
    return this.booksService.updateOne(id, dto);
  }
}
