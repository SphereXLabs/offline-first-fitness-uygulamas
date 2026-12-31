-keep class ai.onnxruntime.** { *; }
-dontwarn com.gemalto.jp2.**
# AdMob ile gelen WorkManager ve eski Room, bu sınıfları adıyla kurar; kendi kuralları kurucuyu korumaz.
# Bu satırlar olmadan yayın derlemesi AÇILIŞTA kapanır.
-keep class * extends androidx.room.RoomDatabase { <init>(); }
-keep class * extends androidx.work.InputMerger { <init>(); }
-keep class * extends androidx.work.ListenableWorker { <init>(android.content.Context, androidx.work.WorkerParameters); }
