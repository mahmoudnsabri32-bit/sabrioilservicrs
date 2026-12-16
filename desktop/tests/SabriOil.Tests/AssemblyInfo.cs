using Xunit;

// الأحداث ثابتة (static) بين الاختبارات، فنشغلها بالتتابع
[assembly: CollectionBehavior(DisableTestParallelization = true)]
