# 🎨 10 Patterns שחוזרים בכל ראיון

## דברים שצריך לדעת מהראש - העתק את זה!

---

## Pattern #1: CRUD בסיסי מלא

```typescript
// ===== DTO =====
// create-item.dto.ts
export class CreateItemDto {
  @IsString()
  @MinLength(3)
  name: string;

  @IsInt()
  @Min(0)
  price: number;
}

// update-item.dto.ts
export class UpdateItemDto extends PartialType(CreateItemDto) {}

// ===== SERVICE =====
@Injectable()
export class ItemsService {
  constructor(
    @InjectRepository(ItemEntity)
    private repo: Repository<ItemEntity>,
  ) {}

  async create(dto: CreateItemDto) {
    const item = this.repo.create(dto);
    return this.repo.save(item);
  }

  async findAll() {
    return this.repo.find();
  }

  async findOne(id: number) {
    const item = await this.repo.findOne({ where: { id } });
    if (!item) {
      throw new NotFoundException(`Item ${id} not found`);
    }
    return item;
  }

  async update(id: number, dto: UpdateItemDto) {
    const item = await this.findOne(id);
    Object.assign(item, dto);
    return this.repo.save(item);
  }

  async remove(id: number) {
    const item = await this.findOne(id);
    await this.repo.remove(item);
  }
}

// ===== CONTROLLER =====
@Controller('items')
export class ItemsController {
  constructor(private readonly service: ItemsService) {}

  @Post()
  create(@Body() dto: CreateItemDto) {
    return this.service.create(dto);
  }

  @Get()
  findAll() {
    return this.service.findAll();
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.service.findOne(id);
  }

  @Put(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateItemDto) {
    return this.service.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.service.remove(id);
  }
}
```

---

## Pattern #2: חיפוש + פגינציה

```typescript
// ===== DTO =====
export class SearchQueryDto {
  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Type(() => Number)
  offset?: number = 0;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(100)
  @Type(() => Number)
  limit?: number = 10;
}

// ===== SERVICE =====
async search(query: SearchQueryDto) {
  const qb = this.repo.createQueryBuilder('item');

  if (query.search) {
    qb.where('LOWER(item.name) LIKE LOWER(:search)', {
      search: `%${query.search}%`,
    });
  }

  const [data, total] = await qb
    .skip(query.offset)
    .take(query.limit)
    .getManyAndCount();

  return {
    data,
    meta: {
      total,
      offset: query.offset,
      limit: query.limit,
      hasMore: query.offset + query.limit < total,
    },
  };
}

// ===== CONTROLLER =====
@Get('search')
search(@Query() query: SearchQueryDto) {
  return this.service.search(query);
}
```

---

## Pattern #3: Resource עם בעלות (Ownership)

```typescript
// ===== DTO =====
export class CreateItemDto {
  @IsString()
  name: string;
  // אל תקבל ownerId ב-DTO! תקבל מהuser המחובר
}

// ===== SERVICE =====
async create(dto: CreateItemDto, userId: number) {
  const item = this.repo.create({
    ...dto,
    ownerId: userId,
  });
  return this.repo.save(item);
}

async update(id: number, dto: UpdateItemDto, userId: number) {
  const item = await this.findOne(id);

  // בדוק בעלות
  if (item.ownerId !== userId) {
    throw new ForbiddenException('You can only update your own items');
  }

  Object.assign(item, dto);
  return this.repo.save(item);
}

async remove(id: number, userId: number) {
  const item = await this.findOne(id);

  if (item.ownerId !== userId) {
    throw new ForbiddenException('You can only delete your own items');
  }

  await this.repo.remove(item);
}

// ===== CONTROLLER =====
// קודם - custom decorator
export const CurrentUser = createParamDecorator(
  (data: unknown, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    return request.user;
  },
);

@Controller('items')
export class ItemsController {
  @Post()
  @UseGuards(JwtAuthGuard)
  create(@Body() dto: CreateItemDto, @CurrentUser() user: any) {
    return this.service.create(dto, user.userId);
  }

  @Put(':id')
  @UseGuards(JwtAuthGuard)
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateItemDto,
    @CurrentUser() user: any,
  ) {
    return this.service.update(id, dto, user.userId);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  remove(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: any,
  ) {
    return this.service.remove(id, user.userId);
  }
}
```

---

## Pattern #4: Relations (Parent → Children)

```typescript
// ===== ENTITIES =====
@Entity()
export class CategoryEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  name: string;

  @OneToMany(() => ItemEntity, item => item.category)
  items: ItemEntity[];
}

@Entity()
export class ItemEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  name: string;

  @ManyToOne(() => CategoryEntity, category => category.items)
  category: CategoryEntity;

  @Column()
  categoryId: number;
}

// ===== SERVICE =====
// קבל כל הitems של category
async getCategoryItems(categoryId: number) {
  const category = await this.categoryRepo.findOne({
    where: { id: categoryId },
    relations: ['items'],
  });

  if (!category) {
    throw new NotFoundException('Category not found');
  }

  return category.items;
}

// צור item עם category
async createItem(dto: CreateItemDto, categoryId: number) {
  const category = await this.categoryRepo.findOne({
    where: { id: categoryId },
  });

  if (!category) {
    throw new NotFoundException('Category not found');
  }

  const item = this.itemRepo.create({
    ...dto,
    categoryId,
  });

  return this.itemRepo.save(item);
}

// ===== CONTROLLER =====
@Get('categories/:categoryId/items')
getCategoryItems(@Param('categoryId', ParseIntPipe) categoryId: number) {
  return this.service.getCategoryItems(categoryId);
}

@Post('categories/:categoryId/items')
createItem(
  @Param('categoryId', ParseIntPipe) categoryId: number,
  @Body() dto: CreateItemDto,
) {
  return this.service.createItem(dto, categoryId);
}
```

---

## Pattern #5: Filtering מתקדם

```typescript
// ===== DTO =====
export class FilterItemsDto {
  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @IsInt()
  @Type(() => Number)
  categoryId?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Type(() => Number)
  minPrice?: number;

  @IsOptional()
  @IsInt()
  @Type(() => Number)
  maxPrice?: number;

  @IsOptional()
  @IsEnum(['ASC', 'DESC'])
  sortOrder?: 'ASC' | 'DESC' = 'ASC';

  @IsOptional()
  @IsString()
  sortBy?: string = 'createdAt';
}

// ===== SERVICE =====
async filter(filters: FilterItemsDto) {
  const qb = this.repo.createQueryBuilder('item');

  // Search
  if (filters.search) {
    qb.andWhere('LOWER(item.name) LIKE LOWER(:search)', {
      search: `%${filters.search}%`,
    });
  }

  // Category
  if (filters.categoryId) {
    qb.andWhere('item.categoryId = :categoryId', {
      categoryId: filters.categoryId,
    });
  }

  // Price range
  if (filters.minPrice !== undefined) {
    qb.andWhere('item.price >= :minPrice', {
      minPrice: filters.minPrice,
    });
  }

  if (filters.maxPrice !== undefined) {
    qb.andWhere('item.price <= :maxPrice', {
      maxPrice: filters.maxPrice,
    });
  }

  // Sort
  qb.orderBy(`item.${filters.sortBy}`, filters.sortOrder);

  return qb.getMany();
}

// ===== CONTROLLER =====
@Get()
filter(@Query() filters: FilterItemsDto) {
  return this.service.filter(filters);
}

// GET /items?search=book&categoryId=3&minPrice=50&maxPrice=200&sortBy=price&sortOrder=DESC
```

---

## Pattern #6: Batch Operations

```typescript
// ===== DTO =====
export class BulkCreateDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateItemDto)
  items: CreateItemDto[];
}

export class BulkDeleteDto {
  @IsArray()
  @IsInt({ each: true })
  ids: number[];
}

// ===== SERVICE =====
async createMany(dtos: CreateItemDto[]) {
  const items = dtos.map(dto => this.repo.create(dto));
  return this.repo.save(items);
}

async deleteMany(ids: number[]) {
  const result = await this.repo.delete({ id: In(ids) });
  return {
    deleted: result.affected,
  };
}

async updateMany(ids: number[], updates: Partial<ItemEntity>) {
  await this.repo.update({ id: In(ids) }, updates);
  return this.repo.findByIds(ids);
}

// ===== CONTROLLER =====
@Post('bulk')
createMany(@Body() dto: BulkCreateDto) {
  return this.service.createMany(dto.items);
}

@Delete('bulk')
deleteMany(@Body() dto: BulkDeleteDto) {
  return this.service.deleteMany(dto.ids);
}
```

---

## Pattern #7: Nested Resources

```typescript
// GET /users/:userId/posts/:postId/comments

// ===== SERVICE =====
async getComment(userId: number, postId: number, commentId: number) {
  const comment = await this.commentRepo.findOne({
    where: { id: commentId },
    relations: ['post', 'post.user'],
  });

  if (!comment) {
    throw new NotFoundException('Comment not found');
  }

  // בדוק שהpost שייך לuser
  if (comment.post.userId !== userId) {
    throw new NotFoundException('Post not found for this user');
  }

  // בדוק שהcomment שייך לpost
  if (comment.postId !== postId) {
    throw new NotFoundException('Comment not found for this post');
  }

  return comment;
}

// ===== CONTROLLER =====
@Get('users/:userId/posts/:postId/comments/:commentId')
getComment(
  @Param('userId', ParseIntPipe) userId: number,
  @Param('postId', ParseIntPipe) postId: number,
  @Param('commentId', ParseIntPipe) commentId: number,
) {
  return this.service.getComment(userId, postId, commentId);
}
```

---

## Pattern #8: Status/State Management

```typescript
// ===== ENTITY =====
export enum OrderStatus {
  PENDING = 'pending',
  PROCESSING = 'processing',
  SHIPPED = 'shipped',
  DELIVERED = 'delivered',
  CANCELLED = 'cancelled',
}

@Entity()
export class OrderEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({
    type: 'simple-enum',
    enum: OrderStatus,
    default: OrderStatus.PENDING,
  })
  status: OrderStatus;
}

// ===== DTO =====
export class UpdateStatusDto {
  @IsEnum(OrderStatus)
  status: OrderStatus;
}

// ===== SERVICE =====
async updateStatus(id: number, newStatus: OrderStatus) {
  const order = await this.findOne(id);

  // Business rules
  if (order.status === OrderStatus.CANCELLED) {
    throw new BadRequestException('Cannot update cancelled order');
  }

  if (order.status === OrderStatus.DELIVERED) {
    throw new BadRequestException('Cannot update delivered order');
  }

  // Validate status transition
  const validTransitions = {
    [OrderStatus.PENDING]: [OrderStatus.PROCESSING, OrderStatus.CANCELLED],
    [OrderStatus.PROCESSING]: [OrderStatus.SHIPPED, OrderStatus.CANCELLED],
    [OrderStatus.SHIPPED]: [OrderStatus.DELIVERED],
    [OrderStatus.DELIVERED]: [],
    [OrderStatus.CANCELLED]: [],
  };

  if (!validTransitions[order.status].includes(newStatus)) {
    throw new BadRequestException(
      `Cannot transition from ${order.status} to ${newStatus}`,
    );
  }

  order.status = newStatus;
  return this.repo.save(order);
}

// ===== CONTROLLER =====
@Patch(':id/status')
updateStatus(
  @Param('id', ParseIntPipe) id: number,
  @Body() dto: UpdateStatusDto,
) {
  return this.service.updateStatus(id, dto.status);
}
```

---

## Pattern #9: Aggregations & Statistics

```typescript
// ===== SERVICE =====
async getStatistics(categoryId?: number) {
  const qb = this.repo.createQueryBuilder('item');

  if (categoryId) {
    qb.where('item.categoryId = :categoryId', { categoryId });
  }

  const [items, count] = await qb.getManyAndCount();

  const totalPrice = items.reduce((sum, item) => sum + item.price, 0);
  const avgPrice = count > 0 ? totalPrice / count : 0;
  const minPrice = count > 0 ? Math.min(...items.map(i => i.price)) : 0;
  const maxPrice = count > 0 ? Math.max(...items.map(i => i.price)) : 0;

  return {
    count,
    totalPrice,
    avgPrice,
    minPrice,
    maxPrice,
  };
}

// עם TypeORM aggregation
async getStatistics(categoryId?: number) {
  const qb = this.repo.createQueryBuilder('item');

  if (categoryId) {
    qb.where('item.categoryId = :categoryId', { categoryId });
  }

  const result = await qb
    .select('COUNT(item.id)', 'count')
    .addSelect('SUM(item.price)', 'total')
    .addSelect('AVG(item.price)', 'average')
    .addSelect('MIN(item.price)', 'min')
    .addSelect('MAX(item.price)', 'max')
    .getRawOne();

  return {
    count: parseInt(result.count),
    total: parseFloat(result.total) || 0,
    average: parseFloat(result.average) || 0,
    min: parseFloat(result.min) || 0,
    max: parseFloat(result.max) || 0,
  };
}

// ===== CONTROLLER =====
@Get('statistics')
getStatistics(@Query('categoryId', ParseIntPipe) categoryId?: number) {
  return this.service.getStatistics(categoryId);
}
```

---

## Pattern #10: Soft Delete

```typescript
// ===== ENTITY =====
@Entity()
export class ItemEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  name: string;

  @Column({ nullable: true })
  deletedAt?: Date;
}

// ===== SERVICE =====
async findAll() {
  return this.repo.find({
    where: { deletedAt: IsNull() },  // רק לא מחוקים
  });
}

async findOne(id: number) {
  const item = await this.repo.findOne({
    where: { id, deletedAt: IsNull() },
  });

  if (!item) {
    throw new NotFoundException();
  }

  return item;
}

async softDelete(id: number) {
  const item = await this.findOne(id);
  item.deletedAt = new Date();
  return this.repo.save(item);
}

async restore(id: number) {
  const item = await this.repo.findOne({
    where: { id },  // מצא גם מחוקים
  });

  if (!item) {
    throw new NotFoundException();
  }

  item.deletedAt = null;
  return this.repo.save(item);
}

async findDeleted() {
  return this.repo.find({
    where: { deletedAt: Not(IsNull()) },  // רק מחוקים
  });
}

// ===== CONTROLLER =====
@Delete(':id')
softDelete(@Param('id', ParseIntPipe) id: number) {
  return this.service.softDelete(id);
}

@Post(':id/restore')
restore(@Param('id', ParseIntPipe) id: number) {
  return this.service.restore(id);
}

@Get('deleted')
findDeleted() {
  return this.service.findDeleted();
}
```

---

## 🚨 טעויות נפוצות - אל תעשה!

### ❌ לא לזרוק string

```typescript
// רע
throw 'Not found';

// טוב
throw new NotFoundException('Not found');
```

### ❌ לא לשכוח async/await

```typescript
// רע
findOne(id: number) {
  return this.repo.findOne({ where: { id } });  // Promise!
}

// טוב
async findOne(id: number) {
  return await this.repo.findOne({ where: { id } });
}
```

### ❌ לא לשכוח validation

```typescript
// רע
export class CreateDto {
  name: string; // אין validation!
}

// טוב
export class CreateDto {
  @IsString()
  @MinLength(3)
  name: string;
}
```

### ❌ לא לשכוח @Type() ב-query params

```typescript
// רע
export class QueryDto {
  @IsInt()
  limit: number; // יהיה string!
}

// טוב
export class QueryDto {
  @IsInt()
  @Type(() => Number)
  limit: number;
}
```

### ❌ לא לבדוק null לפני update

```typescript
// רע
async update(id: number, dto: UpdateDto) {
  Object.assign(book, dto);  // book לא קיים!
  return this.repo.save(book);
}

// טוב
async update(id: number, dto: UpdateDto) {
  const book = await this.findOne(id);  // זרוק error אם לא נמצא
  Object.assign(book, dto);
  return this.repo.save(book);
}
```

### ❌ לא להחזיר סיסמאות

```typescript
// רע - מחזיר password!
async findOne(id: number) {
  return this.userRepo.findOne({ where: { id } });
}

// טוב
@Entity()
export class UserEntity {
  @Column()
  @Exclude()  // לא יוחזר בresponse
  password: string;
}
```

---

## 💾 Snippets מהירים - שמור אצלך!

### צור module מהר

```bash
nest g module items
nest g controller items
nest g service items
```

### Template מהיר לDTO

```typescript
export class Create{Name}Dto {
  @IsString()
  @MinLength(3)
  @MaxLength(100)
  name: string;
}

export class Update{Name}Dto extends PartialType(Create{Name}Dto) {}
```

### Template מהיר לEntity

```typescript
@Entity()
export class {Name}Entity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  name: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
```

---

זהו! 10 patterns שיכסו את 90% מהראיון.
עכשיו תתרגל ב-[QUICK-EXERCISES.md](QUICK-EXERCISES.md)! 🎯
