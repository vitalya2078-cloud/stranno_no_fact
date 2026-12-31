plugins { id("com.android.application"); id("org.jetbrains.kotlin.android") }

// Ключ подписи в git не хранится: путь и пароль берутся из переменных среды (см. game/README.md).
val ks = System.getenv("ELTAR_KEYSTORE")

android {
    namespace = "ru.eltar.chronicles"
    compileSdk = 35
    defaultConfig {
        applicationId = "ru.eltar.chronicles"
        minSdk = 26
        targetSdk = 35
        versionCode = 1
        versionName = "1.0"
    }
    buildFeatures { buildConfig = true }
    if (ks != null) signingConfigs.create("release") {
        storeFile = file(ks); storePassword = System.getenv("ELTAR_KEYSTORE_PASS"); keyAlias = "eltar"; keyPassword = storePassword
    }
    buildTypes { release { isMinifyEnabled = false; signingConfig = signingConfigs.findByName("release") } }
    sourceSets["main"].assets.srcDirs("../../web") // вся игра лежит в game/web и попадает в APK как есть
    compileOptions { sourceCompatibility = JavaVersion.VERSION_17; targetCompatibility = JavaVersion.VERSION_17 }
    kotlinOptions { jvmTarget = "17" }
}
dependencies { testImplementation("junit:junit:4.13.2") }
