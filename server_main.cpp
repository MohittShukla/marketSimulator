// server_main.cpp
// WebSocket-ready wrapper around the original HFT matching engine.
// CORE CLASSES (Order, Trade, Node, list, OrderBook) ARE IDENTICAL TO main.cpp.
// Only additions: JSON serialization + stdin command parsing in EngineServer.

#include<iostream>
#include<string>
#include<vector>
#include<unordered_map>
#include<map>
#include <thread>
#include <chrono>
#include <cstdlib>
#include <ctime>
#include <sstream>
#include <algorithm>
using namespace std;

// ============================================================
// ORIGINAL STRUCTS — UNTOUCHED
// ============================================================
struct Order{
  int OrderId;
  int Quantity;
  bool is_buy; 
  int Price;
};

struct Trade{
  int BuyerId;
  int SellerId;
  int MatchQuantity;
  int MatchPrice;
};

// ============================================================
// ORIGINAL NODE CLASS — UNTOUCHED
// ============================================================
class Node{
public:
  Node* prev;
  Node* next;
  Order order;
  Node(Order value){
    prev = NULL;
    next = NULL;
    order = value;
  }
};

// ============================================================
// ORIGINAL LIST CLASS — UNTOUCHED
// ============================================================
class list{ 
  public:
   Node* head;
   Node* tail; 
    list(){
       head = NULL;
       tail = NULL;
    }

    void add_node(Node* newNode){
    if(head == NULL && tail == NULL){
      head = newNode;
      tail = newNode;
      return;

    } 


    tail->next = newNode;
    newNode->prev = tail;
    tail = newNode;
    
    }

    void delete_node(Node* target){
      if(target->prev != NULL){
        target->prev->next = target->next;
      } 
      else{
        head = target->next; 
      }

      if(target->next != NULL){
       target->next->prev = target->prev; 
      }
      else{
        tail = target->prev;  
      }
      delete(target);

    }
    int quantity(){
      Node* temp = head;
      int count = 0;
      while(temp != NULL){
        count += temp->order.Quantity;
        temp = temp->next;
      }
      return count;
    }
};

// ============================================================
// ORIGINAL ORDERBOOK CLASS — UNTOUCHED (except print_trade
// now also pushes to a trade log vector for JSON emission)
// ============================================================
class OrderBook{

  unordered_map<int,Node*> order_map;
  map<int,list,greater<int>> bids;
  map<int,list> asks;
  public:

  // --- Added: accessors for JSON serialization (read-only) ---
  const map<int,list,greater<int>>& getBids() const { return bids; }
  const map<int,list>& getAsks() const { return asks; }
  const unordered_map<int,Node*>& getOrderMap() const { return order_map; }

  // --- Added: trade log for JSON emission ---
  vector<Trade> recentTrades;
  vector<string> engineLog;

  void print_order(){
    for(auto &it: bids){
      cout<< " Price -> "<<it.first<< " ";
      cout<< "Amount of Shares available-> "<<it.second.quantity()<<endl;
    }
    cout<<endl;
    for(auto &it: asks){
      cout<< " Price -> "<<it.first<< " ";
      cout<< "Amount of Shares available-> "<<it.second.quantity()<<endl;
    }
    cout<<endl;
  }
  
  void print_trade(Trade newTrade){
  cout << "🔥 TRADE EXECUTED: " << newTrade.MatchQuantity 
     << " shares @ $" << newTrade.MatchPrice 
     << " (Buyer: " << newTrade.BuyerId << ", Seller: " << newTrade.SellerId << ")\n";
  }



  void delete_order(int target){
    if(order_map.find(target) == order_map.end()) return;
    Node* order_to_delete = order_map[target];
    bool status = order_to_delete->order.is_buy;
    int order_price = order_to_delete->order.Price;
   if(status){
     bids[order_price].delete_node(order_to_delete);
     if(bids[order_price].head == NULL){
       bids.erase(order_price);
     }
   }
   else{ 
     asks[order_price].delete_node(order_to_delete);
     if(asks[order_price].head == NULL){
       asks.erase(order_price);
     }
   }
    order_map.erase(target);
  }




  void process_order(Order incoming){
    if(incoming.is_buy){

   while(incoming.Quantity > 0 && !asks.empty() && incoming.Price >= asks.begin()->first){
     int best_ask_price = asks.begin()->first;
     list& sellers = asks.begin()->second;
     Node* resting_sellers = sellers.head;

     int amount_placed = min(incoming.Quantity,resting_sellers->order.Quantity);
     // Putting the values of Trade to the trade struct   
    Trade newTrade;
    newTrade.MatchQuantity= amount_placed;
    newTrade.BuyerId = incoming.OrderId;
      newTrade.SellerId = resting_sellers->order.OrderId;
    newTrade.MatchPrice = best_ask_price;

    print_trade(newTrade);
    recentTrades.push_back(newTrade);

     incoming.Quantity -= amount_placed;
     resting_sellers->order.Quantity -= amount_placed;

     int currQuantity = resting_sellers->order.Quantity;

     if(currQuantity == 0){
       
       order_map.erase(resting_sellers->order.OrderId);

       sellers.delete_node(resting_sellers);
       if(sellers.head == NULL){
         asks.erase(best_ask_price);
       }
     }
  
    

   } 
   if(incoming.Quantity > 0){
     Node* newNode = new Node(incoming);
     bids[incoming.Price].add_node(newNode);
     order_map[incoming.OrderId] = newNode;
   }

  }
    else{
      
      while(incoming.Quantity > 0 && !bids.empty() && incoming.Price <= bids.begin()->first){
        int best_buy_price = bids.begin()->first;

        list& buyers = bids.begin()->second;

        Node* resting_buyers = buyers.head;
        
        int amount_placed = min(incoming.Quantity,resting_buyers->order.Quantity);
// Putting the values of Trade to the trade struct   
    Trade newTrade;
    newTrade.MatchQuantity= amount_placed;
    newTrade.SellerId = incoming.OrderId;
      newTrade.BuyerId = resting_buyers->order.OrderId;
    newTrade.MatchPrice = best_buy_price;

    print_trade(newTrade);
    recentTrades.push_back(newTrade);


        incoming.Quantity -= amount_placed;

        resting_buyers->order.Quantity -= amount_placed;

        int resting_quantity = resting_buyers->order.Quantity; 
        
        if(resting_quantity == 0){
          buyers.delete_node(resting_buyers);
          order_map.erase(resting_buyers->order.OrderId);
          if(buyers.head == NULL){
            bids.erase(best_buy_price);
          }
        }

      }
      if(incoming.Quantity > 0){
        Node* newNode = new Node(incoming);
        asks[incoming.Price].add_node(newNode);
        order_map[incoming.OrderId] = newNode;
      }
    
      
    }
  } 
};

// ============================================================
// ENGINE SERVER — NEW CODE (does NOT modify core classes)
// Reads commands from stdin, emits JSON state to stdout.
// ============================================================
class EngineServer {
  OrderBook book;
  int nextOrderId = 1;

  // Escape a string for JSON
  string jsonEscape(const string& s) {
    string result;
    for (char c : s) {
      if (c == '"') result += "\\\"";
      else if (c == '\\') result += "\\\\";
      else if (c == '\n') result += "\\n";
      else result += c;
    }
    return result;
  }

  // Serialize the full book state as JSON
  string serializeState() {
    stringstream ss;
    ss << "{";
    
    // Bids
    ss << "\"bids\":[";
    bool first = true;
    for (auto& it : book.getBids()) {
      if (!first) ss << ",";
      first = false;
      // Collect individual orders at this price level
      ss << "{\"price\":" << it.first << ",\"totalQty\":" << const_cast<::list&>(it.second).quantity();
      ss << ",\"orders\":[";
      Node* n = const_cast<::list&>(it.second).head;
      bool firstOrder = true;
      while (n) {
        if (!firstOrder) ss << ",";
        firstOrder = false;
        ss << "{\"id\":" << n->order.OrderId << ",\"qty\":" << n->order.Quantity << "}";
        n = n->next;
      }
      ss << "]}";
    }
    ss << "],";

    // Asks
    ss << "\"asks\":[";
    first = true;
    for (auto& it : book.getAsks()) {
      if (!first) ss << ",";
      first = false;
      ss << "{\"price\":" << it.first << ",\"totalQty\":" << const_cast<::list&>(it.second).quantity();
      ss << ",\"orders\":[";
      Node* n = const_cast<::list&>(it.second).head;
      bool firstOrder = true;
      while (n) {
        if (!firstOrder) ss << ",";
        firstOrder = false;
        ss << "{\"id\":" << n->order.OrderId << ",\"qty\":" << n->order.Quantity << "}";
        n = n->next;
      }
      ss << "]}";
    }
    ss << "],";

    // Spread
    int bestBid = -1, bestAsk = -1;
    if (!book.getBids().empty()) bestBid = book.getBids().begin()->first;
    if (!book.getAsks().empty()) bestAsk = book.getAsks().begin()->first;
    int spread = (bestBid >= 0 && bestAsk >= 0) ? (bestAsk - bestBid) : -1;
    ss << "\"bestBid\":" << bestBid << ",\"bestAsk\":" << bestAsk << ",\"spread\":" << spread << ",";

    // Recent trades
    ss << "\"trades\":[";
    first = true;
    for (auto& t : book.recentTrades) {
      if (!first) ss << ",";
      first = false;
      ss << "{\"buyerId\":" << t.BuyerId << ",\"sellerId\":" << t.SellerId
         << ",\"qty\":" << t.MatchQuantity << ",\"price\":" << t.MatchPrice << "}";
    }
    ss << "],";

    // Engine log
    ss << "\"engineLog\":[";
    first = true;
    for (auto& l : book.engineLog) {
      if (!first) ss << ",";
      first = false;
      ss << "\"" << jsonEscape(l) << "\"";
    }
    ss << "],";

    // Total orders
    ss << "\"totalOrders\":" << book.getOrderMap().size();
    ss << ",\"nextOrderId\":" << nextOrderId;

    ss << "}";
    return ss.str();
  }

  // Build engine log messages for an order
  void logOrderProcessing(Order& incoming, int prevBestBid, int prevBestAsk, 
                           vector<Trade>& matchedTrades, int remainingQty) {
    string side = incoming.is_buy ? "Buy" : "Sell";
    string orderType = (!incoming.is_buy && !book.getBids().empty() && incoming.Price <= book.getBids().begin()->first) ||
                       (incoming.is_buy && !book.getAsks().empty() && incoming.Price >= book.getAsks().begin()->first)
                       ? "Market" : "Limit";
    
    stringstream ss;
    
    if (matchedTrades.empty()) {
      ss << "Limit " << side << " of " << incoming.Quantity << " shares @ $" << incoming.Price 
         << " received. No match found. Order resting in " << (incoming.is_buy ? "Bids" : "Asks") << " map.";
      book.engineLog.push_back(ss.str());
    } else {
      int totalMatched = 0;
      for (auto& t : matchedTrades) totalMatched += t.MatchQuantity;
      
      ss << (incoming.is_buy ? "Buy" : "Sell") << " of " << (totalMatched + remainingQty)
         << " shares @ $" << incoming.Price << " received. C++ Engine swept the " 
         << (incoming.is_buy ? "Asks" : "Bids") << " map. ";
      
      for (auto& t : matchedTrades) {
        ss << "Matched " << t.MatchQuantity << " shares @ $" << t.MatchPrice 
           << " (with Order #" << (incoming.is_buy ? t.SellerId : t.BuyerId) << "). ";
      }
      
      if (remainingQty > 0) {
        ss << remainingQty << " shares remaining, placed in " << (incoming.is_buy ? "Bids" : "Asks") << " map.";
      } else {
        ss << "Order fully filled.";
      }
      
      // Check spread change
      int newBestBid = -1, newBestAsk = -1;
      if (!book.getBids().empty()) newBestBid = book.getBids().begin()->first;
      if (!book.getAsks().empty()) newBestAsk = book.getAsks().begin()->first;
      
      int oldSpread = (prevBestBid >= 0 && prevBestAsk >= 0) ? (prevBestAsk - prevBestBid) : -1;
      int newSpread = (newBestBid >= 0 && newBestAsk >= 0) ? (newBestAsk - newBestBid) : -1;
      
      if (oldSpread >= 0 && newSpread >= 0 && oldSpread != newSpread) {
        ss << " Spread " << (newSpread > oldSpread ? "widened" : "narrowed") 
           << " from $" << oldSpread << " to $" << newSpread << ".";
      }
      
      book.engineLog.push_back(ss.str());
    }
  }

public:
  void run() {
    srand(time(0));
    
    // Emit ready signal
    cout << "EVENT:READY:{}" << endl;
    cout.flush();
    
    string line;
    while (getline(cin, line)) {
      if (line.empty()) continue;
      
      book.recentTrades.clear();
      book.engineLog.clear();
      
      // Parse command: ADD <qty> <price> <is_buy> | DELETE <orderId> | STATE | SEED
      stringstream cmd(line);
      string action;
      cmd >> action;
      
      if (action == "ADD") {
        int qty, price, isBuy;
        cmd >> qty >> price >> isBuy;
        
        Order incoming;
        incoming.OrderId = nextOrderId++;
        incoming.Quantity = qty;
        incoming.Price = price;
        incoming.is_buy = (isBuy == 1);
        
        // Capture pre-state
        int prevBestBid = -1, prevBestAsk = -1;
        if (!book.getBids().empty()) prevBestBid = book.getBids().begin()->first;
        if (!book.getAsks().empty()) prevBestAsk = book.getAsks().begin()->first;
        
        size_t tradesBefore = book.recentTrades.size();
        
        book.process_order(incoming);
        
        // Collect matched trades for this order
        vector<Trade> matchedTrades(book.recentTrades.begin() + tradesBefore, book.recentTrades.end());
        int remainingQty = incoming.Quantity;
        for (auto& t : matchedTrades) remainingQty -= t.MatchQuantity;
        // Note: remainingQty here is the INCOMING order's remaining, but process_order
        // already modifies incoming.Quantity. Let's recalculate.
        // Actually incoming is passed by value and modified inside process_order.
        // So we recalculate:
        int totalMatched = 0;
        for (auto& t : matchedTrades) totalMatched += t.MatchQuantity;
        remainingQty = qty - totalMatched;
        
        logOrderProcessing(incoming, prevBestBid, prevBestAsk, matchedTrades, remainingQty);
        
        cout << "EVENT:ORDER:" << serializeState() << endl;
        cout.flush();
      }
      else if (action == "DELETE") {
        int orderId;
        cmd >> orderId;
        
        if (book.getOrderMap().find(orderId) != book.getOrderMap().end()) {
          Node* n = book.getOrderMap().at(orderId);
          stringstream ss;
          ss << "Cancel Order #" << orderId << " (" 
             << (n->order.is_buy ? "Buy" : "Sell") << " " << n->order.Quantity 
             << " shares @ $" << n->order.Price << "). Node deleted from " 
             << (n->order.is_buy ? "Bids" : "Asks") << " linked list. ";
          
          book.delete_order(orderId);
          
          // Check if price level was removed
          ss << "Order map entry erased.";
          book.engineLog.push_back(ss.str());
        } else {
          stringstream ss;
          ss << "Cancel Order #" << orderId << " failed — order not found in order_map.";
          book.engineLog.push_back(ss.str());
        }
        
        cout << "EVENT:DELETE:" << serializeState() << endl;
        cout.flush();
      }
      else if (action == "STATE") {
        cout << "EVENT:STATE:" << serializeState() << endl;
        cout.flush();
      }
      else if (action == "SEED") {
        // Seed the book with some initial orders for a realistic starting state
        book.engineLog.push_back("Seeding order book with initial market maker orders...");
        
        // Add asks: 101-110
        for (int p = 101; p <= 110; p++) {
          int numOrders = (rand() % 3) + 1;
          for (int j = 0; j < numOrders; j++) {
            Order o;
            o.OrderId = nextOrderId++;
            o.Quantity = (rand() % 80) + 20;
            o.Price = p;
            o.is_buy = false;
            book.process_order(o);
          }
        }
        // Add bids: 90-100
        for (int p = 100; p >= 90; p--) {
          int numOrders = (rand() % 3) + 1;
          for (int j = 0; j < numOrders; j++) {
            Order o;
            o.OrderId = nextOrderId++;
            o.Quantity = (rand() % 80) + 20;
            o.Price = p;
            o.is_buy = true;
            book.process_order(o);
          }
        }
        
        book.engineLog.push_back("Order book seeded. Bids: $90-$100, Asks: $101-$110.");
        
        cout << "EVENT:SEED:" << serializeState() << endl;
        cout.flush();
      }
      else if (action == "RESET") {
        // Not modifying OrderBook class — just create a fresh server
        // We'll handle this at the Node.js level by restarting the process
        cout << "EVENT:RESET:{}" << endl;
        cout.flush();
        return;
      }
    }
  }
};

int main() {
  // Disable stdout buffering for real-time IPC
  ios_base::sync_with_stdio(false);
  cin.tie(NULL);
  
  EngineServer server;
  server.run();
  
  return 0;
}
