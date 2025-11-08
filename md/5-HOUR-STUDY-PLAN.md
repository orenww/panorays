# ⏰ תוכנית לימוד 5 שעות - כתיבת Controllers & Services

## 🎯 המטרה

להיות מוכן לכתוב controllers ו-services "רגילים" בראיון של 2-3 שעות - קבלת params, query, body, עיבוד ב-service, החזרת תשובות.

---

## 📅 פילוח 5 השעות

### ⏱️ שעה 1: חזרה מהירה + הקמת סביבה (60 דקות)

**00:00-00:15 | קרא מהר**

- [ ] פתח [CONTROLLERS-SERVICES-GUIDE.md](CONTROLLERS-SERVICES-GUIDE.md)
- [ ] קרא את החלק "Controller Patterns הכי נפוצים"
- [ ] קרא את החלק "Service Patterns הכי נפוצים"

**00:15-00:30 | ודא שהפרויקט רץ**

- [ ] `cd books-live`
- [ ] `npm install`
- [ ] `npm run start:dev`
- [ ] בדוק http://localhost:3000
- [ ] פתח Postman/Thunder Client

**00:30-00:45 | חזרה על הקוד הקיים**

- [ ] פתח [src/books/books.controller.ts](src/books/books.controller.ts)
- [ ] קרא כל endpoint - הבן מה הוא עושה
- [ ] פתח [src/books/books.service.ts](src/books/books.service.ts)
- [ ] קרא כל method - הבן את הלוגיקה

**00:45-01:00 | תרגיל חימום ראשון**

- [ ] **תרגיל #1** מ-[QUICK-EXERCISES.md](QUICK-EXERCISES.md)
- [ ] פתרון: 10 דקות כתיבה + 5 דקות בדיקה

---

### ⏱️ שעה 2: תרגול Controllers - כל סוגי הפרמטרים (60 דקות)

**01:00-01:15 | תרגיל #2 - Query Parameters**

- [ ] תרגיל מ-QUICK-EXERCISES
- [ ] דגש: `@Query()`, validation, defaults

**01:15-01:30 | תרגיל #3 - Path Parameters**

- [ ] תרגיל מ-QUICK-EXERCISES
- [ ] דגש: `@Param()`, ParseIntPipe, validation

**01:30-01:45 | תרגיל #4 - Request Body**

- [ ] תרגיל מ-QUICK-EXERCISES
- [ ] דגש: `@Body()`, DTO, class-validator

**01:45-02:00 | תרגיל #5 - Combined (Query + Param + Body)**

- [ ] תרגיל מ-QUICK-EXERCISES
- [ ] דגש: שילוב כל הסוגים ביחד

---

### ⏱️ שעה 3: תרגול Services - לוגיקה עסקית (60 דקות)

**02:00-02:15 | תרגיל #6 - Service עם Repository**

- [ ] תרגיל מ-QUICK-EXERCISES
- [ ] דגש: CRUD פשוט, error handling

**02:15-02:30 | תרגיל #7 - Service עם QueryBuilder**

- [ ] תרגיל מ-QUICK-EXERCISES
- [ ] דגש: where, filtering, search

**02:30-02:45 | תרגיל #8 - Service עם Relations**

- [ ] תרגיל מ-QUICK-EXERCISES
- [ ] דגש: join, eager/lazy loading

**02:45-03:00 | תרגיל #9 - Service עם Business Logic**

- [ ] תרגיל מ-QUICK-EXERCISES
- [ ] דגש: validation, calculations, multiple operations

---

### ⏱️ שעה 4: תרגול משולב + Patterns נפוצים (60 דקות)

**03:00-03:20 | תרגיל #10 - Feature מלא (Controller + Service)**

- [ ] תרגיל מ-QUICK-EXERCISES
- [ ] דגש: end-to-end, כל השכבות

**03:20-03:35 | חזרה על Patterns**

- [ ] פתח [COMMON-PATTERNS.md](COMMON-PATTERNS.md)
- [ ] קרא "10 Patterns שחוזרים בכל ראיון"
- [ ] העתק לעצמך את הsnippets החשובים

**03:35-03:50 | תיקון טעויות נפוצות**

- [ ] קרא "טעויות נפוצות ואיך להימנע"
- [ ] עבור על הקוד שכתבת - יש טעויות?

**03:50-04:00 | הפסקה! ☕**

- [ ] קום, תזוז, שתה מים
- [ ] רגע של אוויר

---

### ⏱️ שעה 5: סימולציה של ראיון (60 דקות)

**04:00-04:30 | תרגיל ראיון מלא #1**

- [ ] בחר תרגיל מורכב מ-QUICK-EXERCISES
- [ ] **זמן אותך 25 דקות**
- [ ] דבר בקול רם כאילו יש מראיין
- [ ] כתוב: DTO → Service → Controller
- [ ] בדוק עם Postman

**04:30-05:00 | תרגיל ראיון מלא #2**

- [ ] עוד תרגיל מורכב
- [ ] **זמן 25 דקות**
- [ ] שוב - דבר בקול רם!
- [ ] בדוק שהכל עובד

---

## 🎯 מה חשוב להתמקד בו

### ✅ Must Know (90% מהראיון)

1. **@Get(), @Post(), @Put(), @Delete()** - decorators בסיסיים
2. **@Body(), @Param(), @Query()** - קבלת input
3. **DTO + class-validator** - validation
4. **Service עם Repository** - CRUD בסיסי
5. **Error handling** - throw NotFoundException, BadRequestException
6. **TypeORM find/save/update/delete** - פעולות בסיסיות

### ⚠️ Nice to Have (10% מהראיון)

- Guards מורכבים
- Interceptors
- Custom decorators
- Testing
- Advanced TypeORM

---

## 📝 Quick Reference למהירות

### Controller Skeleton

```typescript
@Controller('resource')
export class ResourceController {
  constructor(private readonly service: ResourceService) {}

  @Post()
  create(@Body() dto: CreateDto) {
    return this.service.create(dto);
  }

  @Get()
  findAll(@Query() query: QueryDto) {
    return this.service.findAll(query);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.service.findOne(id);
  }

  @Put(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateDto) {
    return this.service.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.service.remove(id);
  }
}
```

### Service Skeleton

```typescript
@Injectable()
export class ResourceService {
  constructor(
    @InjectRepository(Entity)
    private repository: Repository<Entity>,
  ) {}

  async create(dto: CreateDto) {
    const entity = this.repository.create(dto);
    return this.repository.save(entity);
  }

  async findAll(query: QueryDto) {
    return this.repository.find();
  }

  async findOne(id: number) {
    const entity = await this.repository.findOne({ where: { id } });
    if (!entity) {
      throw new NotFoundException('Not found');
    }
    return entity;
  }

  async update(id: number, dto: UpdateDto) {
    const entity = await this.findOne(id);
    Object.assign(entity, dto);
    return this.repository.save(entity);
  }

  async remove(id: number) {
    const entity = await this.findOne(id);
    await this.repository.remove(entity);
  }
}
```

### DTO Skeleton

```typescript
export class CreateDto {
  @IsString()
  @MinLength(3)
  name: string;

  @IsInt()
  @Min(0)
  age: number;

  @IsEmail()
  email: string;
}

export class UpdateDto extends PartialType(CreateDto) {}

export class QueryDto {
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
```

---

## 🎬 סיכום - מה לעשות עכשיו

1. ⏰ **הקצה 5 שעות רצופות** (או 2.5 + 2.5 עם הפסקה)
2. 📖 **עקוב אחרי התוכנית** - שעה אחרי שעה
3. ⌨️ **כתוב קוד אמיתי** - אל תסתפק בקריאה!
4. 🗣️ **דבר בקול רם** - תרגל הסבר
5. ⏱️ **זמן את עצמך** - בשעה 5 תרגל עם טיימר
6. ✅ **בדוק שהקוד רץ** - אל תעבור תרגיל בלי בדיקה

**אחרי 5 השעות האלה אתה תהיה READY! 💪**

---

## 💡 טיפ אחרון

אם נגמר לך הזמן והספקת רק 3-4 שעות:

- **חובה**: שעה 1 + שעה 2 (controllers)
- **חשוב**: שעה 3 (services)
- **אם יש זמן**: שעה 5 (סימולציה)

**הכי חשוב**: תרגול מעשי עם ידיים על המקלדת!

בהצלחה! 🚀
