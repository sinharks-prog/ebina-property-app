import React, { useState, useEffect } from 'react';

const SHEET_CSV_URL = "https://docs.google.com/spreadsheets/d/e/2PACX-1vROVehIbpvCSxAQjduwj5U_MBQmjhAfJl7J0FYeUpwQxHlSivezjnrJd3KjBUyqEEaFN84sHAl7Z1b9/pub?output=csv";

const PropertyApp = () => {
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedProperty, setSelectedProperty] = useState(null);
  const [filter, setFilter] = useState('all');
  const [sortBy, setSortBy] = useState('total');

  // CSVパース関数
  const parseCSV = (csv) => {
    const lines = csv.split('\n');
    const headers = lines[0].split(',').map(h => h.trim().replace(/"/g, ''));
    
    return lines.slice(1).filter(line => line.trim()).map((line, index) => {
      // CSV行をパース（カンマ区切り、ダブルクォート対応）
      const values = [];
      let current = '';
      let inQuotes = false;
      
      for (let char of line) {
        if (char === '"') {
          inQuotes = !inQuotes;
        } else if (char === ',' && !inQuotes) {
          values.push(current.trim());
          current = '';
        } else {
          current += char;
        }
      }
      values.push(current.trim());

      // オブジェクトに変換
      const obj = {};
      headers.forEach((header, i) => {
        obj[header] = values[i] || '';
      });

      // 数値変換と整形
      return {
        id: index + 1,
        name: obj['物件名'] || '',
        type: obj['種別'] || '',
        price: parseFloat(obj['価格（万円）']) || 0,
        landArea: parseFloat(obj['土地面積（㎡）']) || 0,
        buildingArea: parseFloat(obj['建物面積（㎡）']) || 0,
        area: obj['エリア'] || '',
        walk: parseFloat(obj['徒歩（分）']) || 0,
        age: parseFloat(obj['築年数']) || 0,
        shape: obj['土地形状'] || '',
        road: obj['道路条件'] || '',
        notice: obj['告知事項'] || 'なし',
        hazard: obj['ハザード'] || '範囲外',
        wall: obj['擁壁'] || 'なし',
        rosenka: parseFloat(obj['路線価（千円/㎡）']) || 0,
        imageUrl: obj['画像URL'] || '',
        buildingRemain: obj['建物残存率'] || '',
        buildingValue: parseFloat(obj['建物理論価格']) || 0,
        landEval: parseFloat(obj['簡易土地評価']) || 0,
        landRatio: parseFloat(String(obj['簡易土地割合']).replace('%', '')) || 0,
        landJudge: obj['簡易判定'] || '',
        preciseEval: obj['精密土地評価'] || '',
        preciseRatio: obj['精密土地割合'] || '',
        preciseJudge: obj['精密判定'] || '',
        totalAsset: parseFloat(obj['資産総額']) || 0,
        totalEval: parseFloat(String(obj['総合評価']).replace('%', '')) || 0,
        totalJudge: obj['総合判定'] || ''
      };
    }).filter(p => p.name); // 空行を除外
  };

  // データ取得
  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const response = await fetch(SHEET_CSV_URL);
        if (!response.ok) throw new Error('データ取得に失敗しました');
        const csv = await response.text();
        const data = parseCSV(csv);
        setProperties(data);
        setError(null);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  // フィルタリング
  const filteredProperties = properties.filter(p => {
    if (filter === 'all') return true;
    if (filter === 'new') return p.type === '新築';
    if (filter === 'used') return p.type === '中古';
    if (filter === 'good') return p.totalEval >= 100 || p.landRatio >= 100;
    return true;
  });

  // ソート
  const sortedProperties = [...filteredProperties].sort((a, b) => {
    if (sortBy === 'total') return b.totalEval - a.totalEval;
    if (sortBy === 'land') return b.landRatio - a.landRatio;
    if (sortBy === 'price') return a.price - b.price;
    if (sortBy === 'walk') return a.walk - b.walk;
    return 0;
  });

  // 判定の色
  const getJudgeColor = (judge) => {
    if (!judge) return 'bg-gray-100 text-gray-600 border-gray-300';
    if (judge.includes('◎')) return 'bg-green-100 text-green-800 border-green-300';
    if (judge.includes('○')) return 'bg-blue-100 text-blue-800 border-blue-300';
    if (judge.includes('△')) return 'bg-yellow-100 text-yellow-800 border-yellow-300';
    return 'bg-red-100 text-red-800 border-red-300';
  };

  // 評価バー
  const EvalBar = ({ value, max = 150, label, showValue = true }) => {
    const numValue = parseFloat(value) || 0;
    const width = Math.min((numValue / max) * 100, 100);
    const color = numValue >= 100 ? 'bg-green-500' : numValue >= 80 ? 'bg-blue-500' : numValue >= 60 ? 'bg-yellow-500' : 'bg-red-500';
    return (
      <div className="mt-1">
        <div className="flex justify-between text-xs text-gray-600 mb-1">
          <span>{label}</span>
          {showValue && <span className="font-bold">{numValue.toFixed(1)}%</span>}
        </div>
        <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
          <div className={`h-full ${color} transition-all duration-500`} style={{ width: `${width}%` }} />
        </div>
      </div>
    );
  };

  // デフォルト画像
  const getImageUrl = (property) => {
    if (property.imageUrl && property.imageUrl.startsWith('http')) {
      return property.imageUrl;
    }
    // デフォルト画像
    const defaults = [
      'https://images.unsplash.com/photo-1518780664697-55e3ad937233?w=400',
      'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?w=400',
      'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=400',
      'https://images.unsplash.com/photo-1580587771525-78b9dba3b914?w=400',
      'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=400',
      'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=400',
    ];
    return defaults[property.id % defaults.length];
  };

  // 物件カード
  const PropertyCard = ({ property }) => {
    const isSelected = selectedProperty?.id === property.id;
    return (
      <div
        onClick={() => setSelectedProperty(isSelected ? null : property)}
        className={`bg-white rounded-xl shadow-md overflow-hidden cursor-pointer transition-all duration-300 hover:shadow-xl hover:-translate-y-1 ${isSelected ? 'ring-2 ring-blue-500' : ''}`}
      >
        <div className="relative">
          <img 
            src={getImageUrl(property)} 
            alt={property.name} 
            className="w-full h-40 object-cover"
            onError={(e) => {
              e.target.src = 'https://images.unsplash.com/photo-1518780664697-55e3ad937233?w=400';
            }}
          />
          <div className="absolute top-2 left-2 flex gap-1 flex-wrap">
            <span className={`px-2 py-1 rounded-full text-xs font-bold ${property.type === '新築' ? 'bg-orange-500 text-white' : 'bg-gray-700 text-white'}`}>
              {property.type}
            </span>
            {property.totalJudge && (
              <span className={`px-2 py-1 rounded-full text-xs font-bold border ${getJudgeColor(property.totalJudge)}`}>
                {property.totalJudge}
              </span>
            )}
          </div>
          <div className="absolute bottom-2 right-2 bg-black/70 text-white px-3 py-1 rounded-lg">
            <span className="text-lg font-bold">{property.price.toLocaleString()}</span>
            <span className="text-xs">万円</span>
          </div>
        </div>
        
        <div className="p-4">
          <h3 className="font-bold text-lg mb-1 truncate">{property.name}</h3>
          <div className="flex gap-3 text-sm text-gray-600 mb-3 flex-wrap">
            <span>🚶 {property.walk}分</span>
            <span>📐 {property.landArea}㎡</span>
            <span>🏠 {property.type === '新築' ? '新築' : `築${property.age}年`}</span>
          </div>
          
          <EvalBar value={property.landRatio} label="土地割合（簡易）" />
          <EvalBar value={property.totalEval} label="総合評価" />
          
          <div className="mt-3 flex flex-wrap gap-1">
            <span className="px-2 py-0.5 bg-gray-100 rounded text-xs">{property.shape}</span>
            <span className="px-2 py-0.5 bg-gray-100 rounded text-xs">{property.road}</span>
            {property.hazard !== '範囲外' && property.hazard && (
              <span className="px-2 py-0.5 bg-red-100 text-red-700 rounded text-xs">{property.hazard}</span>
            )}
            {property.notice !== 'なし' && property.notice && (
              <span className="px-2 py-0.5 bg-yellow-100 text-yellow-700 rounded text-xs">{property.notice}</span>
            )}
          </div>
        </div>
      </div>
    );
  };

  // 詳細モーダル
  const DetailModal = ({ property, onClose }) => {
    if (!property) return null;
    return (
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50" onClick={onClose}>
        <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
          <img 
            src={getImageUrl(property)} 
            alt={property.name} 
            className="w-full h-56 object-cover"
            onError={(e) => {
              e.target.src = 'https://images.unsplash.com/photo-1518780664697-55e3ad937233?w=400';
            }}
          />
          
          <div className="p-6">
            <div className="flex justify-between items-start mb-4 flex-wrap gap-2">
              <div>
                <h2 className="text-2xl font-bold">{property.name}</h2>
                <p className="text-3xl font-bold text-blue-600 mt-1">{property.price.toLocaleString()}万円</p>
              </div>
              <div className="flex flex-col gap-1">
                <span className={`px-3 py-1 rounded-full text-sm font-bold border ${getJudgeColor(property.landJudge)}`}>
                  土地: {property.landJudge || '-'}
                </span>
                <span className={`px-3 py-1 rounded-full text-sm font-bold border ${getJudgeColor(property.totalJudge)}`}>
                  総合: {property.totalJudge || '-'}
                </span>
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-4 mb-4">
              <div className="bg-gray-50 p-3 rounded-lg">
                <p className="text-sm text-gray-600">土地面積</p>
                <p className="text-xl font-bold">{property.landArea}㎡ <span className="text-sm font-normal">({(property.landArea / 3.306).toFixed(1)}坪)</span></p>
              </div>
              <div className="bg-gray-50 p-3 rounded-lg">
                <p className="text-sm text-gray-600">建物面積</p>
                <p className="text-xl font-bold">{property.buildingArea}㎡</p>
              </div>
              <div className="bg-gray-50 p-3 rounded-lg">
                <p className="text-sm text-gray-600">駅徒歩</p>
                <p className="text-xl font-bold">{property.walk}分</p>
              </div>
              <div className="bg-gray-50 p-3 rounded-lg">
                <p className="text-sm text-gray-600">築年数</p>
                <p className="text-xl font-bold">{property.type === '新築' ? '新築' : `${property.age}年`}</p>
              </div>
            </div>
            
            <div className="mb-4">
              <h3 className="font-bold mb-2">📊 評価詳細</h3>
              <div className="bg-gray-50 p-4 rounded-lg space-y-3">
                <EvalBar value={property.landRatio} max={150} label="土地割合（実勢価格ベース）" />
                <EvalBar value={property.totalEval} max={150} label="総合評価（土地＋建物）" />
                <div className="text-sm text-gray-600 mt-2 space-y-1">
                  <p>土地評価額: {property.landEval?.toLocaleString() || '-'}万円</p>
                  <p>建物理論価格: {property.buildingValue?.toLocaleString() || '-'}万円</p>
                  <p>資産総額: {property.totalAsset?.toLocaleString() || '-'}万円</p>
                  <p>路線価: {property.rosenka || '-'}千円/㎡</p>
                </div>
              </div>
            </div>

            <div className="mb-4">
              <h3 className="font-bold mb-2">📋 物件詳細</h3>
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div className="bg-gray-50 p-2 rounded flex justify-between">
                  <span className="text-gray-600">土地形状</span>
                  <span className="font-medium">{property.shape}</span>
                </div>
                <div className="bg-gray-50 p-2 rounded flex justify-between">
                  <span className="text-gray-600">道路条件</span>
                  <span className="font-medium">{property.road}</span>
                </div>
                <div className="bg-gray-50 p-2 rounded flex justify-between">
                  <span className="text-gray-600">告知事項</span>
                  <span className={`font-medium ${property.notice !== 'なし' ? 'text-yellow-700' : ''}`}>{property.notice || 'なし'}</span>
                </div>
                <div className="bg-gray-50 p-2 rounded flex justify-between">
                  <span className="text-gray-600">ハザード</span>
                  <span className={`font-medium ${property.hazard !== '範囲外' ? 'text-red-700' : ''}`}>{property.hazard || '範囲外'}</span>
                </div>
                <div className="bg-gray-50 p-2 rounded flex justify-between">
                  <span className="text-gray-600">擁壁</span>
                  <span className={`font-medium ${property.wall !== 'なし' ? 'text-orange-700' : ''}`}>{property.wall || 'なし'}</span>
                </div>
                <div className="bg-gray-50 p-2 rounded flex justify-between">
                  <span className="text-gray-600">エリア</span>
                  <span className="font-medium">{property.area}</span>
                </div>
              </div>
            </div>

            {property.preciseJudge && property.preciseJudge !== '-' && (
              <div className="mb-4">
                <h3 className="font-bold mb-2">🏦 精密評価（売却・担保）</h3>
                <div className="bg-blue-50 p-3 rounded-lg">
                  <div className="flex justify-between items-center">
                    <span>精密土地割合: {property.preciseRatio}</span>
                    <span className={`px-2 py-1 rounded text-sm font-bold ${getJudgeColor(property.preciseJudge)}`}>
                      {property.preciseJudge}
                    </span>
                  </div>
                </div>
              </div>
            )}
            
            <button
              onClick={onClose}
              className="mt-4 w-full py-3 bg-gray-800 text-white rounded-xl font-bold hover:bg-gray-700 transition"
            >
              閉じる
            </button>
          </div>
        </div>
      </div>
    );
  };

  // ローディング表示
  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">データを読み込み中...</p>
        </div>
      </div>
    );
  }

  // エラー表示
  if (error) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center bg-white p-8 rounded-xl shadow-lg">
          <p className="text-red-600 text-xl mb-4">⚠️ エラーが発生しました</p>
          <p className="text-gray-600 mb-4">{error}</p>
          <button 
            onClick={() => window.location.reload()} 
            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            再読み込み
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100">
      {/* ヘッダー */}
      <header className="bg-white shadow-sm sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-4 py-4">
          <h1 className="text-xl font-bold text-gray-800">🏠 海老名市 物件比較ツール</h1>
          <p className="text-sm text-gray-500">Side FIRE目指す人のための不動産評価 | {properties.length}件の物件</p>
        </div>
      </header>
      
      {/* フィルター・ソート */}
      <div className="bg-white border-b sticky top-16 z-30">
        <div className="max-w-6xl mx-auto px-4 py-3 flex flex-wrap gap-2 items-center justify-between">
          <div className="flex gap-2 flex-wrap">
            {[
              { key: 'all', label: 'すべて' },
              { key: 'good', label: '◎○のみ' },
              { key: 'new', label: '新築' },
              { key: 'used', label: '中古' },
            ].map(f => (
              <button
                key={f.key}
                onClick={() => setFilter(f.key)}
                className={`px-3 py-1 rounded-full text-sm transition ${filter === f.key ? 'bg-blue-600 text-white' : 'bg-gray-100 hover:bg-gray-200'}`}
              >
                {f.label}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm text-gray-600">並べ替え:</span>
            <select
              value={sortBy}
              onChange={e => setSortBy(e.target.value)}
              className="border rounded-lg px-3 py-1 text-sm"
            >
              <option value="total">総合評価順</option>
              <option value="land">土地割合順</option>
              <option value="price">価格が安い順</option>
              <option value="walk">駅が近い順</option>
            </select>
          </div>
        </div>
      </div>
      
      {/* 物件一覧 */}
      <main className="max-w-6xl mx-auto px-4 py-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {sortedProperties.map(property => (
            <PropertyCard key={property.id} property={property} />
          ))}
        </div>
        
        {sortedProperties.length === 0 && (
          <div className="text-center py-12 text-gray-500">
            該当する物件がありません
          </div>
        )}
      </main>
      
      {/* 比較サマリー */}
      <div className="bg-white border-t mt-8">
        <div className="max-w-6xl mx-auto px-4 py-6">
          <h2 className="font-bold text-lg mb-4">📊 比較サマリー</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-3 py-2 text-left">物件名</th>
                  <th className="px-3 py-2 text-right">価格</th>
                  <th className="px-3 py-2 text-right">土地割合</th>
                  <th className="px-3 py-2 text-right">総合評価</th>
                  <th className="px-3 py-2 text-center">判定</th>
                </tr>
              </thead>
              <tbody>
                {sortedProperties.map(p => (
                  <tr key={p.id} className="border-b hover:bg-gray-50 cursor-pointer" onClick={() => setSelectedProperty(p)}>
                    <td className="px-3 py-2 font-medium">{p.name}</td>
                    <td className="px-3 py-2 text-right">{p.price.toLocaleString()}万</td>
                    <td className="px-3 py-2 text-right">{p.landRatio.toFixed(1)}%</td>
                    <td className="px-3 py-2 text-right">{p.totalEval.toFixed(1)}%</td>
                    <td className="px-3 py-2 text-center">
                      <span className={`px-2 py-0.5 rounded text-xs ${getJudgeColor(p.totalJudge)}`}>
                        {p.totalJudge}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* 凡例 */}
      <div className="bg-gray-50 border-t">
        <div className="max-w-6xl mx-auto px-4 py-4">
          <h3 className="font-bold text-sm mb-2">📖 評価の見方</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-gray-600">
            <div>
              <p className="font-medium">土地割合（簡易）</p>
              <p>実勢価格ベースで土地としてお得か判断</p>
            </div>
            <div>
              <p className="font-medium">総合評価</p>
              <p>土地＋建物の資産価値 vs 販売価格</p>
            </div>
            <div>
              <p className="font-medium">精密評価</p>
              <p>路線価ベースの売却・担保評価</p>
            </div>
          </div>
        </div>
      </div>
      
      {/* フッター */}
      <footer className="bg-gray-800 text-white text-center py-4 text-sm">
        <p>🏠 海老名市物件比較ツール | データ: Googleスプレッドシート連携</p>
        <p className="text-gray-400 text-xs mt-1">※この評価は参考値です。最終判断は専門家にご相談ください。</p>
      </footer>
      
      {/* 詳細モーダル */}
      <DetailModal property={selectedProperty} onClose={() => setSelectedProperty(null)} />
    </div>
  );
};

export default PropertyApp;
