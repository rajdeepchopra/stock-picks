const fs=require('node:fs'),vm=require('node:vm')
const src=['data.js','app.js'].map(file=>fs.readFileSync(file,'utf8')).join('\n')
const rows=vm.runInNewContext(src.slice(0,src.indexOf('const count='))+'\nrankings.slice(0,20)')
const headers=['Rank','Company','Total Score /100','FY','Price CAGR 2021–25','Revenue CAGR','EPS CAGR','Mean ROE','FCF USD','FCF CAGR','Debt/equity','EBIT/interest','EBIT CAGR','Sector median','Forward P/E','Forecast EPS growth','Forward PEG','CapEx / sales','R&D / sales','Combined','Diluted shares Δ','Insider net','13F Q3 25','Q4 25','Q1 26','Q2 26','Q3 26','Increases','Thesis']
const out=['# VTI compounders · December 23, 2026','',
'The reinvestment bonus favors capital-intensive companies. Banks, insurers and asset-light services can score lower. No sector is automatically excluded.',
'',
'The local November 30 VTI snapshot covers 1,000 positions. The initial screen stopped early for some holdings. The ranking covers verified passes only. Annual data end in FY2025 or FY2026 as shown. Growth spans five years and ROE averages five fiscal years. Forward estimates are from December 23, 2026. Insider activity covers the preceding 12 months. Institutional shares span Q3 2025 through Q3 2026.',
'',
'All seven tests must pass. Revenue CAGR >10%, diluted EPS CAGR >15%, mean ROE >18%, FCF >0, FCF CAGR >15%, debt/equity below 0.50 and EBIT/interest >5×.',
'',headers.join(' | '),headers.map(()=> '---').join(' | ')]
rows.forEach((s,i)=>{
 const url='https://stockanalysis.com/stocks/'+s.ticker.toLowerCase()+'/'
 out.push([i+1,'['+s.ticker+']('+url+'financials/income-statement/)',s.points.reduce((a,b)=>a+b).toFixed(1),s.fy,Number.isFinite(s.priceGrowth)?'['+s.priceGrowth.toFixed(2)+'%]('+s.priceSource+')':'N/A',...s.data.flat(),s.thesis].join(' | '))
})
out.push('','## Scoring and sources','',
'Share price CAGR from year-end 2020 to year-end 2025 excludes dividends and earns half a point per positive percentage point up to 10 points. Click each price growth figure for its source. Multiply all remaining raw points by 0.90. Financial tests contribute 60 raw points. Positive FCF is required for the growth score. Each growth, ROE or coverage score starts at five and scales to ten at twice its threshold. Leverage earns ten minus ten times debt/equity. EBIT growth above both 15% and the peer median earns ten. Forward PEG from 0.75 through 1.50 earns eight. Divide forward adjusted P/E by forecast adjusted EPS growth in percentage points. Nonpositive growth yields N/A.',
'',
'Reinvestment above 15% earns four plus up to four more at 30%. Flat or falling diluted shares earn three plus up to three more at a 10% decline. Discretionary insider buying or minimal selling and four consecutive institutional increases each earn four. Unverified measures earn zero. Changes in 13F reporting populations and splits can affect share totals.',
'',
'Annual growth and diluted share changes compound five published changes, subject to rounding. Micron uses [FY2021 SEC endpoints](https://www.sec.gov/Archives/edgar/data/723125/000072312521000065/mu-20210902.htm) for EPS and FCF because intermediate values changed sign. FCF is operating cash flow less CapEx. EBIT uses operating income, including [NVIDIA FY2021](https://www.sec.gov/Archives/edgar/data/1045810/000104581023000082/a2023annualreport.pdf), Micron FY2021 and [Tesla FY2020](https://www.sec.gov/Archives/edgar/data/1318605/000156459021004599/tsla-10k_20201231.htm). Click tickers for income statements.','')
for(const s of rows){
 const u='https://stockanalysis.com/stocks/'+s.ticker.toLowerCase()+'/'
 out.push('- '+s.ticker+' · [Ratios]('+u+'financials/ratios/) · [Cash flow]('+u+'financials/cash-flow-statement/) · [Forecast]('+u+'forecast/) · [13F](https://www.filingexplorer.com/cusips/'+s.cusip+')')
}
fs.writeFileSync('Compounders.md',out.join('\n')+'\n')
