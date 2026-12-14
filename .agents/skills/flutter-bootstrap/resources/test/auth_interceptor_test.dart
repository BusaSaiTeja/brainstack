import 'dart:async';
import 'dart:typed_data';
import 'package:dio/dio.dart';
import 'package:my_app/core/network/auth_interceptor.dart';
import 'package:my_app/core/storage/storage_keys.dart';
import 'package:flutter_test/flutter_test.dart';
import 'auth_repository_test.dart' show MemorySecureStore;

class DelayedAdapter implements HttpClientAdapter {
  final started = Completer<void>();
  final response = Completer<ResponseBody>();
  @override
  Future<ResponseBody> fetch(
    RequestOptions options,
    Stream<Uint8List>? body,
    Future<void>? cancelFuture,
  ) {
    if (!started.isCompleted) started.complete();
    return response.future;
  }

  @override
  void close({bool force = false}) {}
}

void main() {
  for (final status in [200, 401]) {
    test(
      'old identity response ($status) cannot enter or replay in a new session',
      () async {
        var generation = 0;
        var refreshes = 0;
        final store = MemorySecureStore();
        await store.write(StorageKeys.accessToken, 'old-session');
        final adapter = DelayedAdapter();
        final dio = Dio(BaseOptions(baseUrl: 'https://example.invalid'))
          ..httpClientAdapter = adapter;
        final replay = Dio();
        dio.interceptors.add(
          AuthInterceptor(
            secureStore: store,
            replayClient: replay,
            sessionGeneration: () => generation,
            refreshToken: () async {
              refreshes++;
              return 'new-token';
            },
          ),
        );
        final request = dio.get<void>('/private');
        await adapter.started.future;
        generation++;
        await store.write(StorageKeys.accessToken, 'new-session');
        final result = expectLater(
          request,
          throwsA(
            isA<DioException>().having(
              (e) => e.type,
              'type',
              DioExceptionType.cancel,
            ),
          ),
        );
        adapter.response.complete(ResponseBody.fromString('{}', status));
        await result;
        expect(refreshes, 0);
        expect(await store.read(StorageKeys.accessToken), 'new-session');
        dio.close();
        replay.close();
      },
    );
  }
}
