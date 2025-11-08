import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateBookDto } from './dto/create-book.dto';
import { BookEntity } from './entities/book.entity';
import { ListBooksQueryDto } from './dto/list-books.query.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { DeleteResult, Repository } from 'typeorm';
import { UpdateBookDto } from './dto/update-book.dto';

@Injectable()
export class BooksService {
  //   private nextId = 0;
  //   private readonly items: BookEntity[] = [];

  constructor(
    @InjectRepository(BookEntity)
    private repository: Repository<BookEntity>,
  ) {}

  async create(dto: CreateBookDto): Promise<BookEntity> {
    const book = this.repository.create({
      title: dto.title,
      author: dto.author,
      year: dto.year,
    });

    return this.repository.save(book);
  }

  async list(query: ListBooksQueryDto): Promise<BookEntity[]> {
    const queryBuilder = this.repository.createQueryBuilder('book');

    if (query.search) {
      const search = query.search.trim().toLowerCase();

      queryBuilder.where(
        'LOWER(book.title) LIKE :search OR LOWER(book.author) LIKE :search',
        { search: `%${search}%` },
      );
    }

    if (query.offset) {
      queryBuilder.skip(query.offset);
    }

    if (query.limit) {
      queryBuilder.take(query.limit);
    }

    return queryBuilder.getMany();

    // if (query.search) {
    //   const search = query.search.trim().toLowerCase();
    //   filterItems = this.items.filter((item) => {
    //     return (
    //       (item.title ?? '').toLowerCase().includes(search) ||
    //       (item.author ?? '').toLowerCase().includes(search)
    //     );
    //   });
    // }

    // const offset = Math.max(0, query.offset ?? 0);
    // if (offset) {
    //   filterItems = filterItems.slice(query.offset);
    // }

    // const limit =
    //   query.limit != null ? Math.min(Math.max(1, query.limit), 100) : undefined;

    // if (limit) {
    //   filterItems = filterItems.slice(0, limit);
    // }

    // return filterItems;
  }

  async getOne(id: number): Promise<BookEntity> {
    const book = await this.repository.findOneBy({ id });

    if (!book) {
      throw new NotFoundException(`book ${id} not found`);
    }

    return book;
  }

  async deleteOne(id: number): Promise<DeleteResult> {
    const result = await this.repository.delete({ id });

    if (result.affected === 0) {
      throw new NotFoundException(`book ${id} not found`);
    }

    return result;
  }

  async updateOne(id: number, dto: UpdateBookDto): Promise<BookEntity> {
    const result = await this.repository.update(id, dto);
    if (result.affected === 0) {
      throw new NotFoundException(`book ${id} not found`);
    }

    return await this.getOne(id);
  }
}
