# kingcarrot타로 웹사이트 BGM

- 곡: '밝은 밤하늘 · 재즈' (1분, 끝과 처음이 끊김 없이 이어지는 반복용)
- 확정: 2026-12-17 대표님 선택 (재즈 v2)
- 작곡: 멜로디·화음 진행은 클라우드가 새로 만든 것 (기존 곡을 옮기지 않음)
- 연주 소리: 전부 실제 녹음 악기 샘플

| 악기 | 출처 | 라이선스 | 조건 |
|---|---|---|---|
| 피아노 | Salamander Grand Piano V3, Alexander Holm (sfzinstruments 배포판) | CC BY 3.0 | **출처 표기 필수** |
| 콘트라베이스 | VSCO-2 Community Edition, Versilian Studios (Solo Contrabass 피치카토) | CC0 1.0 | 없음 |
| 드럼 | Virtuosity Drums, Versilian Studios·Virtuosity Musical Instruments (sfzinstruments 배포판) | CC0 1.0 | 없음 |

## 사이트에 넣을 출처 문구 (필수)

```
Piano: Salamander Grand Piano by Alexander Holm (CC BY 3.0)
```

## 파일

- `kingcarrot-tarot-bgm.mp3`: 일반 재생용
- `kingcarrot-tarot-bgm.ogg`: 가벼운 웹용
- `make_bgm.py`: 다시 만들 때 쓰는 생성 코드 (샘플 파일은 저장소에 없음)

## 사이트 넣을 때 주의

- 브라우저는 소리 자동 재생을 막으므로 '음악 켜기' 버튼(기본 꺼짐)으로 시작한다.
- mp3는 반복 이음새에 아주 짧은 틈이 생길 수 있어, 끊김 없는 반복은 Web Audio(AudioBuffer loop)로 재생한다.
