// Merge into android/app/build.gradle.kts. Keep one Gradle variant in the product.
// Release task configuration fails when release signing is unavailable.
import java.util.Properties

val releaseKeys = Properties()
val releaseKeyFile = rootProject.file("key.properties")
if (releaseKeyFile.exists()) releaseKeyFile.inputStream().use { releaseKeys.load(it) }
val isRelease = gradle.startParameter.taskNames.any { it.contains("release", ignoreCase = true) }
if (isRelease) {
    listOf("storeFile", "storePassword", "keyAlias", "keyPassword").forEach {
        require(!releaseKeys.getProperty(it).isNullOrBlank()) { "Missing release signing property: $it" }
    }
    require(rootProject.file(releaseKeys.getProperty("storeFile")).exists()) { "Release keystore is missing" }
}
android {
    signingConfigs {
        create("release") {
            keyAlias = releaseKeys.getProperty("keyAlias")
            keyPassword = releaseKeys.getProperty("keyPassword")
            storeFile = releaseKeys.getProperty("storeFile")?.let { rootProject.file(it) }
            storePassword = releaseKeys.getProperty("storePassword")
        }
    }
    buildTypes {
        getByName("release") { signingConfig = signingConfigs.getByName("release") }
    }
}
