import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TextInput, TouchableOpacity, FlatList, Image, StyleSheet, ActivityIndicator } from 'react-native';
import { googleBooksService, GoogleBook } from '../services/googleBooksService';

interface Props {
  onSelectBook: (book: GoogleBook | null) => void;
  placeholder?: string;
  initialValue?: string;
}

export default function BookSearchInput({ onSelectBook, placeholder = 'Buscar libro por título o autor...', initialValue = '' }: Props) {
  const [query, setQuery] = useState(initialValue);
  const [results, setResults] = useState<GoogleBook[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isDropdownVisible, setIsDropdownVisible] = useState(false);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (query.trim().length > 2) {
      setIsLoading(true);
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      timeoutRef.current = setTimeout(async () => {
        const books = await googleBooksService.searchBooks(query);
        setResults(books);
        setIsLoading(false);
        setIsDropdownVisible(true);
      }, 500); // 500ms debounce
    } else {
      setResults([]);
      setIsDropdownVisible(false);
    }
    
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, [query]);

  const handleSelect = (book: GoogleBook) => {
    setQuery(book.title);
    setIsDropdownVisible(false);
    onSelectBook(book);
  };

  const handleTextChange = (text: string) => {
    setQuery(text);
    if (!text.trim()) {
      onSelectBook(null);
    } else if (text !== query) { // solo notificamos null si escriben manualmente, para obligar a seleccionar de nuevo?
      // actually, if they type custom text, we can just treat it as a custom book title.
      onSelectBook({ id: 'custom', title: text });
    }
  };

  return (
    <View style={styles.container}>
      <TextInput
        style={styles.input}
        placeholder={placeholder}
        value={query}
        onChangeText={handleTextChange}
        onFocus={() => { if (results.length > 0) setIsDropdownVisible(true); }}
      />
      {isLoading && (
        <ActivityIndicator size="small" color="#1c2e4a" style={styles.loader} />
      )}
      
      {isDropdownVisible && results.length > 0 && (
        <View style={styles.dropdown}>
          <FlatList
            data={results}
            keyExtractor={(item) => item.id}
            keyboardShouldPersistTaps="handled"
            renderItem={({ item }) => (
              <TouchableOpacity style={styles.resultItem} onPress={() => handleSelect(item)}>
                {item.thumbnail ? (
                  <Image source={{ uri: item.thumbnail }} style={styles.thumbnail} />
                ) : (
                  <View style={[styles.thumbnail, styles.placeholderThumbnail]}>
                    <Text style={styles.placeholderText}>?</Text>
                  </View>
                )}
                <View style={styles.resultTextContainer}>
                  <Text style={styles.resultTitle} numberOfLines={1}>{item.title}</Text>
                  {item.authors && item.authors.length > 0 && (
                    <Text style={styles.resultAuthor} numberOfLines={1}>{item.authors.join(', ')}</Text>
                  )}
                </View>
              </TouchableOpacity>
            )}
          />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'relative',
    zIndex: 10,
    marginBottom: 20,
  },
  input: {
    backgroundColor: '#f8f9fa',
    padding: 15,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#edf2f4',
    fontSize: 16,
  },
  loader: {
    position: 'absolute',
    right: 15,
    top: 15,
  },
  dropdown: {
    position: 'absolute',
    top: 55,
    left: 0,
    right: 0,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#edf2f4',
    borderRadius: 8,
    maxHeight: 200,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    zIndex: 20,
  },
  resultItem: {
    flexDirection: 'row',
    padding: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f1f1',
    alignItems: 'center',
  },
  thumbnail: {
    width: 40,
    height: 60,
    borderRadius: 4,
    marginRight: 10,
  },
  placeholderThumbnail: {
    backgroundColor: '#e2e8f0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  placeholderText: {
    color: '#8d99ae',
    fontWeight: 'bold',
  },
  resultTextContainer: {
    flex: 1,
  },
  resultTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#2b2d42',
  },
  resultAuthor: {
    fontSize: 14,
    color: '#8d99ae',
    marginTop: 2,
  },
});
